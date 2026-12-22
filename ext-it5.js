/* IT support, Level 5 (units it17 to it20): many PCs, and the desk itself, on the same practice PC as Levels 1 to 4.
   Setting PCs up at scale (winget, images, Autopilot and Intune in outline, a list of programs saved and installed); PowerShell for real
   jobs (functions, Import-Csv and Export-Csv, objects of your own, try and catch, Invoke-Command on other PCs); hard faults (stop
   codes, Reliability Monitor, the memory test, a drive's own health, faults that come and go); and running a help desk (priority,
   service levels, change and recovery, starters and leavers on DC01, people's data), ending with a new starter's PC from box to desk.
   Level 5 adds to the setup: @it (the folder C:\IT, with tickets.csv, starters.csv, pcs.csv and office-apps.json), @fleet (the office's
   other PCs: RECEPTION-PC, OFFICE-PC15, whose Domain firewall profile is off, and OFFICE-PC16, which is switched off), @app ID (a program
   installed by winget), @crash (three stop errors in a week, and memory that fails its test), @disk failing, @leaver (Alex Reid's
   domain account) and @newpc (a PC straight from its box: DESKTOP-4K7QJ2M, in no domain, with nothing but Microsoft 365 on it).
   Judging is as before, and now also covers the programs winget keeps, the PC's name and domain, the memory test, the other PCs'
   firewalls, signatures and services, and new domain accounts, their groups and whether they're switched on. */
var IT5_PS = '@ps\n@admin\n@it\n@cd C:\\IT';
var IT5_STEAM = '@ps\n@admin\n@it\n@app Valve.Steam\n@cd C:\\IT';
var IT5_FLEET = '@ps\n@admin\n@it\n@fleet\n@cd C:\\IT';
var IT5_CRASH = '@ps\n@admin\n@it\n@crash';
var IT5_NEW = '@ps\n@admin\n@it\n@newpc\n@cd C:\\IT';
var IT5_AGREE = ' --accept-package-agreements --accept-source-agreements';
var IT5_A1 = 'winget list\nwinget upgrade';
var IT5_A2 = IT5_A1 + '\nwinget import -i office-apps.json' + IT5_AGREE;
var IT5_LOGIN = 'function Get-Login {\n  param($First, $Last)\n  "$First.$Last".ToLower()\n}';
var IT5_H1 = 'function Get-PcHealth {\n  $mp = Get-MpComputerStatus\n  $fw = Get-NetFirewallProfile -Profile Domain\n  [PSCustomObject]@{\n    PC       = $env:COMPUTERNAME\n    Age      = $mp.AntivirusSignatureAge\n    Firewall = $fw.Enabled\n  }\n}\nGet-PcHealth';
var IT5_H2 = IT5_H1 + '\n$job = ${function:Get-PcHealth}\n$two = "RECEPTION-PC", "OFFICE-PC15"\nInvoke-Command -ComputerName $two -ScriptBlock $job |\n  Format-Table PC, Age, Firewall';
var IT5_1001 = '@{LogName="System"; Id=1001}';
var IT5_C1 = 'Get-WinEvent -FilterHashtable ' + IT5_1001 + ' |\n  Format-List TimeCreated, Message';
var IT5_C2 = IT5_C1 + '\nGet-PhysicalDisk | Format-Table FriendlyName, HealthStatus\nbcdedit /bootsequence \'{memdiag}\'\nRestart-Computer';
var IT5_N1 = 'Add-Computer -DomainName office.example -NewName OFFICE-PC17\nRestart-Computer';
var IT5_N2 = IT5_N1 + '\ncd C:\\IT\nwinget import -i office-apps.json' + IT5_AGREE + '\nUpdate-MpSignature';
COURSE_IT.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'it17', title: 'Setting PCs up at scale',
    lessons: [
      {
        id: 'it17l1', title: 'winget, from the keyboard', blurb: 'Find, install, update and remove programs, one line each',
        steps: [
          { t: 'learn', h: 'Programs without the clicking',
            md: 'Setting a PC up by hand means finding each program’s real site, avoiding the adverts dressed as Download buttons, and clicking through every installer. For one PC that’s an hour. For twenty it’s a week.\n\n`winget`, the Windows Package Manager, comes with Windows 11 and does it from the keyboard. `winget search` looks through its catalogue. Here that’s a handful of programs whose versions stand still, where the real one has thousands, and theirs move on.',
            setup: '@ps', code: 'winget search zip' },
          { t: 'learn', h: 'More than one match', oops: true,
            md: 'A word can match several programs, and winget won’t guess which you meant. It lists them, and installs nothing.\n\nThe `Id` column is the way out. It names one program and no other: the publisher, a dot, then the product.',
            setup: '@ps\n@admin', code: 'winget install zip' },
          { t: 'learn', h: 'Installing by ID',
            md: '`--id` gives the ID, and `-e` (exact) accepts that ID only, not one that merely contains it. winget downloads the installer from its maker, checks it, and runs it with no windows to click through.\n\n“Successfully verified installer hash” matters: the file’s fingerprint is the one on record, so nobody has changed it on the way.',
            setup: '@ps\n@admin', code: 'winget install --id Notepad++.Notepad++ -e' },
          { t: 'learn', h: 'What’s here, and what’s behind',
            md: '`winget list` shows every program on the PC, however it got there. The ones with nothing under `Source`, such as the office’s own Rota Planner, are ones winget can see and can’t update.\n\n`winget upgrade` on its own changes nothing: it lists the programs that have a newer version. Old programs are a common way in for attackers, so that list should be short.',
            setup: '@ps', code: 'winget list\nwinget upgrade' },
          { t: 'learn', h: 'Upgrade, and uninstall',
            md: '`winget upgrade` with an ID updates one program, and `winget upgrade --all` every one it can. `winget uninstall` removes one.\n\nSomebody has put Steam, a games shop, on this office PC.',
            setup: '@ps\n@admin\n@app Valve.Steam', code: 'winget upgrade --id 7zip.7zip -e\nwinget uninstall --id Valve.Steam -e' },
          { t: 'choice', q: 'A colleague’s notes say `winget install zip`. Why is `winget install --id 7zip.7zip -e` better?',
            opts: ['It means the same program every time, whatever else is in the catalogue', 'It downloads faster, because winget needn’t look through its catalogue', 'It works on a PC with no internet connection, and the short one doesn’t', 'It installs the program for every PC in the office, not just this one'], a: 0,
            why: 'New programs join the catalogue all the time, so a loose word can match more tomorrow than today. An exact ID can’t.' },
          { t: 'blank', q: 'Bring VLC up to its newest version', code: 'winget ___ --id VideoLAN.VLC -e', gaps: ['upgrade'],
            opts: ['upgrade', 'list', 'search', 'export'],
            why: '`upgrade` fetches the newer version. The others only look, or write a list.' },
          { t: 'code', q: 'Sam needs Notepad++, whose ID is `Notepad++.Notepad++`, and VLC, `VideoLAN.VLC`, is behind. In this administrator’s PowerShell, install the first and upgrade the second, each by its exact ID, then list everything installed.', starter: ``, setup: '@ps\n@admin', show: true,
            hint: '`winget install --id Notepad++.Notepad++ -e`, `winget upgrade --id VideoLAN.VLC -e`, then `winget list`.',
            sol: 'winget install --id Notepad++.Notepad++ -e\nwinget upgrade --id VideoLAN.VLC -e\nwinget list' }
        ]
      },
      {
        id: 'it17l2', title: 'Images, Autopilot and lists', blurb: 'Three ways to set up many PCs alike',
        steps: [
          { t: 'learn', h: 'An image: one PC, copied',
            md: 'The oldest way to set up many PCs is an image: get one PC exactly right, copy its whole drive to a file, and write that file to the others.\n\nFirst the copy has to forget which PC it was. `sysprep /generalize` removes what must be different on each one, such as its name and its security identifier (SID). Skip it, and every PC claims to be the same one.\n\nAn image also goes stale. Each month’s updates leave it further behind, so somebody has to keep rebuilding it.' },
          { t: 'learn', h: 'Autopilot: straight to the desk', fig: 'it-deploy',
            md: 'With Windows Autopilot nobody in IT opens the box. The supplier registers each PC’s hardware ID with the business, then posts it to the person who’ll use it. They join the Wi-Fi and sign in with their work account.\n\nThe PC joins Microsoft Entra ID, enrols in Intune, the MDM service from Level 4, and Intune sends its settings and programs. It keeps the Windows it came with, so there’s no image to look after. It needs Intune, and a business edition of Windows.' },
          { t: 'order', q: 'A laptop is set up with Autopilot. Put the steps in order.',
            lines: ['The supplier registers its hardware ID', 'It’s posted to the new starter', 'They join the Wi-Fi and sign in', 'It joins Entra ID and enrols in Intune', 'Intune sends settings and programs'],
            why: 'The hardware ID comes first: it’s how Microsoft’s service knows whose PC this is when it first goes online.' },
          { t: 'choice', q: 'Thirty new starters all work from home, in thirty different towns. Which way of setting up their laptops fits best?',
            opts: ['Autopilot: each laptop goes straight to its owner, who signs in', 'An image: write it to all thirty in the office, then post them on', 'By hand: talk each person through every installer over the phone', 'None: let each person set up their laptop as they like it best'], a: 0,
            why: 'Nobody has to touch the laptops first. An image would work, but every laptop would travel twice.' },
          { t: 'learn', h: 'A few first: update rings',
            md: 'With many PCs, a bad update is a bad day for everybody at once. So updates go out in rings: a few PCs first, often IT’s own, then a larger group some days later, then the rest.\n\nIf the first ring has trouble, the update is paused, and most people never notice. Intune and Group Policy both work this way. The first ring should have a mix of PCs and jobs in it, or it won’t find much.' },
          { t: 'learn', h: 'A PC’s programs, as a file',
            md: 'For a small office without Intune, winget can do a good part of the job. `winget export -o` writes a list of the PC’s programs to a file. It holds IDs, not the programs themselves.\n\nIt warns about what no source has, such as the Rota Planner: that one still needs installing by hand.',
            setup: IT5_PS, code: 'winget export -o my-apps.json\nGet-Content my-apps.json' },
          { t: 'learn', h: 'Installing a whole list',
            md: '`winget import -i` installs everything in a list, one after another, and upgrades what’s already there but behind. `office-apps.json`, in `C:\\IT`, is the office’s list.\n\nThe two `--accept` options agree to the licence and source terms in advance. Without them winget may stop to ask, and wait for somebody who’s gone to make tea.',
            setup: IT5_PS, code: 'winget import -i office-apps.json' + IT5_AGREE },
          { t: 'blank', q: 'Install everything in the office’s list', code: 'winget import ___ office-apps.json', gaps: ['-i'],
            opts: ['-i', '-o', '-e', '--id'],
            why: '`-i` is the input file, to read. `-o` is the output file, which `export` writes.' },
          { t: 'code', q: 'OFFICE-PC14 is Sam’s, and works well. You’re in `C:\\IT`. Save a list of its programs there, as `sam-apps.json`, then show what’s in the file.', starter: ``, setup: IT5_PS, show: true,
            hint: '`winget export -o sam-apps.json`, then `Get-Content sam-apps.json`.',
            sol: 'winget export -o sam-apps.json\nGet-Content sam-apps.json' }
        ]
      },
      {
        id: 'it17l3', title: 'Build: the same on every PC', blurb: 'Three stages: look, install the list, tidy and record', build: true,
        steps: [
          { t: 'learn', h: 'A PC changes hands',
            md: 'OFFICE-PC14 is going to somebody new, and should have the office’s programs on it, all up to date, and nothing else. You have an administrator’s PowerShell open in `C:\\IT`, where `office-apps.json` is.\n\nThree stages, and your commands carry over.',
            setup: IT5_STEAM, code: 'Get-ChildItem' },
          { t: 'code', setup: IT5_STEAM, show: 'all',
            q: 'Stage 1. Look first: list every program on the PC, then only those with a newer version.', starter: ``,
            nudge: 'Neither command needs an ID. One lists, and the other changes nothing when it’s used on its own.',
            hint: '`winget list`, then `winget upgrade`.',
            sol: IT5_A1 },
          { t: 'code', setup: IT5_STEAM, carry: true,
            q: 'Stage 2. Install everything in `office-apps.json`, agreeing to the terms in advance, so that it runs with nobody watching.', starter: IT5_A1 + '\n',
            must: [[/--accept-package-agreements/i, 'With nobody watching, winget mustn’t stop to ask about licences: add `--accept-package-agreements`.'], [/--accept-source-agreements/i, 'winget can also ask about its source’s terms: add `--accept-source-agreements`.']],
            nudge: 'One command reads the file and installs the lot. It takes two `--accept` options.',
            hint: '`winget import -i office-apps.json --accept-package-agreements --accept-source-agreements`.',
            sol: IT5_A2 },
          { t: 'code', setup: IT5_STEAM, carry: true, show: true,
            q: 'Stage 3. Remove Steam, `Valve.Steam`, by its exact ID. Save the PC’s list as `office-pc14.json`, then list its programs one last time.', starter: IT5_A2 + '\n',
            nudge: 'Remove first, so that the saved list doesn’t have Steam in it.',
            hint: '`winget uninstall --id Valve.Steam -e`, `winget export -o office-pc14.json`, then `winget list`.',
            why: 'The next PC takes one line, `winget import`, and the file says exactly what this one was given.',
            sol: IT5_A2 + '\nwinget uninstall --id Valve.Steam -e\nwinget export -o office-pc14.json\nwinget list' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'it18', title: 'PowerShell for real jobs',
    lessons: [
      {
        id: 'it18l1', title: 'A list in, a list out', blurb: 'CSV files, functions, and objects of your own',
        steps: [
          { t: 'learn', h: 'A spreadsheet, as objects',
            md: 'Much of IT arrives as a list: new starters, PCs, tickets. Saved from Excel as CSV, comma-separated values, it’s plain text, with the column names on its first line.\n\n`Import-Csv` reads one and hands back an object for each row, with a property for each column. Everything you know about pipelines then works on it.',
            setup: IT5_PS, code: 'Import-Csv starters.csv' },
          { t: 'learn', h: 'Something for each row',
            md: 'Give the rows to `foreach`, and each comes through as `$p`. Inside double quotes a plain variable such as `$name` just works, but a property needs `$( )` round it, as in `$($p.First)`, so that PowerShell works it out first.',
            setup: IT5_PS, code: 'foreach ($p in Import-Csv starters.csv) {\n  "$($p.First) $($p.Last) joins $($p.Team)"\n}' },
          { t: 'learn', h: 'A job with a name: functions',
            md: 'A function gives a job a name, so you can use it again. `param( )` lists what it needs to be told, and whatever it outputs is what it hands back.\n\nName it as cmdlets are named: a verb, a dash, a noun. It lasts until the window closes. To keep it, save it in a script.',
            setup: IT5_PS, code: IT5_LOGIN + '\nGet-Login -First Priya -Last Shah\nGet-Login Leon Marsh' },
          { t: 'learn', h: 'Brackets and commas', oops: true,
            md: 'In most languages you’d call this with brackets and a comma. In PowerShell a comma makes a list, so both names go to `$First` together, and `$Last` gets nothing. There’s no error, only a wrong answer.\n\nCall your functions as you call cmdlets: spaces between, and no brackets.',
            setup: IT5_PS, code: IT5_LOGIN + '\nGet-Login("Priya", "Shah")' },
          { t: 'learn', h: 'Objects of your own',
            md: '`[PSCustomObject]@{ }` makes an object with whatever properties you name. A function that hands back objects, not text, works with `Sort-Object`, `Format-Table` and all the rest.\n\nA property’s value can be a command, such as `Get-Date` here.',
            setup: IT5_PS, code: '[PSCustomObject]@{\n  PC      = $env:COMPUTERNAME\n  Checked = Get-Date -Format yyyy-MM-dd\n}' },
          { t: 'learn', h: 'Back to a file: Export-Csv',
            md: '`Export-Csv` turns objects into a CSV file, which Excel opens. In Windows PowerShell 5.1 it also writes a first line about their type, `#TYPE …`, which only gets in the way: `-NoTypeInformation` leaves it out.\n\nA line that ends in `|` carries on to the next.',
            setup: IT5_PS, code: 'Import-Csv tickets.csv |\n  Where-Object Status -eq Open |\n  Select-Object Number, Subject |\n  Export-Csv open.csv -NoTypeInformation\nGet-Content open.csv' },
          { t: 'choice', q: 'Why does this table never reach the file? `Import-Csv pcs.csv | Format-Table | Export-Csv new.csv`',
            opts: ['`Format-Table` hands on layout for the screen, not the rows themselves', '`Export-Csv` can only save rows that came from `Get-` commands', '`Import-Csv` locks its file, so nothing else can be written meanwhile', '`Format-Table` hides any columns that are wider than the window is'], a: 0,
            why: 'Format last, and only for the screen. To choose columns for a file, use `Select-Object`.' },
          { t: 'blank', q: 'Save the rows, with no line about their type', code: '$rows | Export-Csv pcs.csv ___', gaps: ['-NoTypeInformation'],
            opts: ['-NoTypeInformation', '-NoElement', '-NoClobber', '-NoProfile'],
            why: '`-NoClobber` is real too: it refuses to replace a file that’s already there.' },
          { t: 'code', q: 'Every starter in `starters.csv` needs a sign-in name: first name, a dot, last name, all in small letters. Write a function `Get-Login` that takes `$First` and `$Last` and hands that back. Then, for each starter, make an object with `Name` (such as Priya Shah) and `Login`, and save them all as `logins.csv`, with no type line.', starter: ``, setup: IT5_PS,
            must: [[/function\s+Get-Login\b/i, 'Put the job in a function called `Get-Login`, so that it can be used again.']],
            hint: 'The function is the one from the card. Then `$list = foreach ($p in Import-Csv starters.csv) { … }`, with a `[PSCustomObject]` inside, and `$list | Export-Csv logins.csv -NoTypeInformation`.',
            sol: IT5_LOGIN + '\n$list = foreach ($p in Import-Csv starters.csv) {\n  [PSCustomObject]@{\n    Name  = "$($p.First) $($p.Last)"\n    Login = Get-Login $p.First $p.Last\n  }\n}\n$list | Export-Csv logins.csv -NoTypeInformation' }
        ]
      },
      {
        id: 'it18l2', title: 'Many PCs, and what goes wrong', blurb: 'One command on every PC, and errors you’re ready for',
        steps: [
          { t: 'learn', h: 'One command, many PCs',
            md: '`Invoke-Command` runs a script block on other PCs, all at the same time, and brings back what it gave. It uses PowerShell remoting, as `Enter-PSSession` did in Level 4. In this office, Group Policy has switched remoting on for every PC in the domain.\n\nYou need to be an administrator on the other PCs, not only on this one.',
            setup: IT5_FLEET, code: '$two = "RECEPTION-PC", "OFFICE-PC15"\nInvoke-Command -ComputerName $two -ScriptBlock {\n  hostname\n}' },
          { t: 'learn', h: 'Which PC said that?',
            md: 'What comes back is objects, not text, and each one has gained a property: `PSComputerName`, the PC it came from. Put it first in a table and the answer reads itself.\n\nRECEPTION-PC’s virus signatures are nine days old. Something there needs a look.',
            setup: IT5_FLEET, code: '$two = "RECEPTION-PC", "OFFICE-PC15"\nInvoke-Command -ComputerName $two -ScriptBlock {\n  Get-MpComputerStatus\n} | Format-Table PSComputerName, AntivirusSignatureAge' },
          { t: 'learn', h: 'A PC that doesn’t answer', oops: true,
            md: 'OFFICE-PC16 is switched off. PowerShell says so at length, in red, and still brings back the others’ answers.\n\nThe number of words is no measure of the trouble. The start of the message says which PC, and that it couldn’t be reached: off, asleep, or not on the network.',
            setup: IT5_FLEET, code: '$pcs = "OFFICE-PC15", "OFFICE-PC16"\nInvoke-Command -ComputerName $pcs -ScriptBlock {\n  hostname\n}' },
          { t: 'learn', h: 'Ready for it: try and catch',
            md: 'Put what might fail in `try { }`, and what to do about it in `catch { }`. Inside `catch`, `$_` is the error, and `$_.Exception.Message` its words.\n\nMost cmdlets’ errors are only reported, and the script carries on, so `catch` never hears of them. `-ErrorAction Stop` turns such an error into one that stops, and `catch` gets it.',
            setup: IT5_FLEET, code: 'try {\n  Get-Service Spoler -ErrorAction Stop\n} catch {\n  "Not found: $($_.Exception.Message)"\n}' },
          { t: 'learn', h: 'Your variables stay at home',
            md: 'The script block runs over there, where your variables don’t exist. `$using:` in front of a name carries that one’s value along.',
            setup: IT5_FLEET, code: '$name = "Spooler"\nInvoke-Command -ComputerName OFFICE-PC15 -ScriptBlock {\n  Get-Service $using:name\n}' },
          { t: 'choice', q: 'A script has `try { Get-Service Spoler } catch { "No such service" }`. It shows the red error, and never says “No such service”. Why?',
            opts: ['The error doesn’t stop the command, so `catch` never runs', '`catch` only works on commands that run on another PC', 'The words in `catch` need `Write-Output` in front of them', '`try` hides everything until the whole script has finished'], a: 0,
            why: '`Get-Service Spoler -ErrorAction Stop` makes the error a stopping one, and `catch` takes over.' },
          { t: 'blank', q: 'Let `catch` see the error', code: 'Get-Service Spoler -ErrorAction ___', gaps: ['Stop'],
            opts: ['Stop', 'Continue', 'SilentlyContinue', 'Ignore'],
            why: '`Continue` is the usual way: show it and carry on. `SilentlyContinue` hides it, which hides real faults too.' },
          { t: 'code', q: 'One of RECEPTION-PC and OFFICE-PC15 has its firewall off for the Domain profile. Ask both with `Invoke-Command`, using `Get-NetFirewallProfile -Profile Domain`, and show PSComputerName and Enabled as a table. Turn it on where it’s off, then ask both again.', starter: ``, setup: IT5_FLEET, show: true,
            hint: 'Keep the two names in `$two`. The fix is `Set-NetFirewallProfile -Profile Domain -Enabled True`, in a script block for OFFICE-PC15 only.',
            sol: '$two = "RECEPTION-PC", "OFFICE-PC15"\nInvoke-Command -ComputerName $two -ScriptBlock {\n  Get-NetFirewallProfile -Profile Domain\n} | Format-Table PSComputerName, Enabled\nInvoke-Command -ComputerName OFFICE-PC15 -ScriptBlock {\n  Set-NetFirewallProfile -Profile Domain -Enabled True\n}\nInvoke-Command -ComputerName $two -ScriptBlock {\n  Get-NetFirewallProfile -Profile Domain\n} | Format-Table PSComputerName, Enabled' }
        ]
      },
      {
        id: 'it18l3', title: 'Build: a report on every PC', blurb: 'Three stages: one PC, two PCs, then all of them to a file', build: true,
        steps: [
          { t: 'learn', h: 'Is every PC protected?',
            md: 'The manager would like a file, every Monday, that says how old each PC’s virus signatures are, and whether its firewall is on. You’ll write a function that reports on one PC, then send it round the office.\n\n`${function:Get-PcHealth}` is a function’s body as a script block, ready for `Invoke-Command` to run somewhere else. Three stages, and your commands carry over.',
            setup: IT5_FLEET, code: 'function Get-Hello { "Hello from $env:COMPUTERNAME" }\nInvoke-Command -ComputerName RECEPTION-PC -ScriptBlock ${function:Get-Hello}' },
          { t: 'code', setup: IT5_FLEET, show: true,
            q: 'Stage 1. One PC. Write a function `Get-PcHealth` that hands back one object with three properties: `PC`, from `$env:COMPUTERNAME`; `Age`, Defender’s AntivirusSignatureAge; and `Firewall`, whether the Domain profile is Enabled. Run it here.', starter: ``,
            must: [[/function\s+Get-PcHealth\b/i, 'Put the job in a function called `Get-PcHealth`: stage 2 sends it to other PCs.'], [/\[pscustomobject\]/i, 'Hand back an object, with `[PSCustomObject]@{ … }`, so that stage 3 can save it.']],
            nudge: 'Fetch Defender’s state into one variable and the firewall’s profile into another, then make the object from them.',
            hint: '`$mp = Get-MpComputerStatus` and `$fw = Get-NetFirewallProfile -Profile Domain`, then `[PSCustomObject]@{ PC = $env:COMPUTERNAME; Age = $mp.AntivirusSignatureAge; Firewall = $fw.Enabled }`.',
            sol: IT5_H1 },
          { t: 'code', setup: IT5_FLEET, carry: true, show: true,
            q: 'Stage 2. Two PCs. Run the same function on RECEPTION-PC and OFFICE-PC15, and show PC, Age and Firewall as a table.', starter: IT5_H1 + '\n',
            nudge: 'The function exists only on this PC. Send its body along as the script block.',
            hint: '`Invoke-Command -ComputerName RECEPTION-PC, OFFICE-PC15 -ScriptBlock ${function:Get-PcHealth}`, then `| Format-Table PC, Age, Firewall`.',
            sol: IT5_H2 },
          { t: 'code', setup: IT5_FLEET, carry: true,
            q: 'Stage 3. All of them, to a file. For each of RECEPTION-PC, OFFICE-PC15 and OFFICE-PC16, try the function there. If a PC can’t be reached, make a row with its name as PC, and `no answer` as both Age and Firewall. Save the three rows, with those three columns, as `health.csv`, with no type line.', starter: IT5_H2 + '\n',
            must: [[/\bcatch\b/i, 'A PC that’s off should leave a row that says so. Put `Invoke-Command` in a `try`, and make that row in `catch`.']],
            nudge: 'Go round one PC at a time, so that each has its own `try` and `catch`. The error has to be one that stops.',
            hint: '`$rows = foreach ($pc in $two + "OFFICE-PC16") { try { Invoke-Command -ComputerName $pc -ScriptBlock $job -ErrorAction Stop } catch { [PSCustomObject]@{ PC = $pc; Age = "no answer"; Firewall = "no answer" } } }`, then `$rows | Select-Object PC, Age, Firewall | Export-Csv health.csv -NoTypeInformation`.',
            why: 'Now Monday’s report is one script. It names the PC that needs updates, the one with its firewall off, and the one nobody could reach.',
            sol: IT5_H2 + '\n$rows = foreach ($pc in $two + "OFFICE-PC16") {\n  try {\n    Invoke-Command -ComputerName $pc -ScriptBlock $job -ErrorAction Stop\n  } catch {\n    [PSCustomObject]@{\n      PC       = $pc\n      Age      = "no answer"\n      Firewall = "no answer"\n    }\n  }\n}\n$rows | Select-Object PC, Age, Firewall |\n  Export-Csv health.csv -NoTypeInformation' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'it19', title: 'Hard faults',
    lessons: [
      {
        id: 'it19l1', title: 'Stop codes', blurb: 'What Windows writes down when it stops',
        steps: [
          { t: 'learn', h: 'When Windows stops itself',
            md: 'Sometimes something deep in Windows goes so wrong that carrying on could damage files. Windows stops everything, shows a screen with a stop code, saves a record, and restarts. For years that screen was blue. In current Windows 11 it’s black.\n\nMicrosoft studied where these come from: about 70% from other companies’ drivers, 10% from faulty hardware, 5% from its own code, and 15% too damaged to tell.' },
          { t: 'learn', h: 'What it wrote down: event 1001',
            md: 'You rarely see the screen yourself: “it just restarts” is what people say. The System log has it, as event 1001, from the next start.\n\nThe stop code is the first number, after “The bugcheck was”. The four in brackets are details for whoever wrote the driver. The dump file, in `C:\\Windows\\Minidump`, is a small snapshot that a debugger can read.',
            setup: IT5_CRASH, code: 'Get-WinEvent -FilterHashtable ' + IT5_1001 + ' -MaxEvents 1 |\n  Format-List TimeCreated, Message' },
          { t: 'learn', h: 'A few codes worth knowing',
            md: 'Look a code up in Microsoft’s bug check reference. These come up often:\n\n- `0x0000001A` MEMORY_MANAGEMENT: Windows’ record of memory is damaged. Test the memory.\n- `0x00000050` PAGE_FAULT_IN_NONPAGED_AREA: something asked for memory that isn’t there. A driver, or bad memory.\n- `0x000000D1` DRIVER_IRQL_NOT_LESS_OR_EQUAL: a driver misbehaved, and the screen often names its file.\n- `0x00000124` WHEA_UNCORRECTABLE_ERROR: the hardware itself reported a fault. Think heat, power, processor, memory.\n- `0x0000007B` INACCESSIBLE_BOOT_DEVICE: Windows lost the drive it starts from.' },
          { t: 'choice', q: 'Since a new Wi-Fi driver went on, a laptop stops with `0x000000D1` most days, and the screen names the Wi-Fi driver’s file. Where do you start?',
            opts: ['Roll the Wi-Fi driver back to the version that worked', 'Swap the laptop’s memory for a new pair of sticks', 'Reinstall Windows, since the driver is part of it', 'Replace the drive, before it loses anybody’s files'], a: 0,
            why: 'The code points to a driver, the screen says which, and the timing agrees. Undo the last change first.' },
          { t: 'learn', h: 'No code at all: event 41',
            md: 'Event 41, Kernel-Power, says only that Windows started without having shut down properly. A crash does that, and so does a power cut, a failing power supply, or somebody holding the power button in.\n\nIts details have a BugcheckCode. If that’s 0, there was no stop error, so think about power. If not, it’s the stop code in ordinary decimal. The `-f` operator turns it into the form the reference uses: 159 is `0x0000009F`, a driver that got stuck as the PC went to sleep or woke.',
            setup: '@ps', code: '"0x{0:X8}" -f 159' },
          { t: 'learn', h: 'Only this week',
            md: 'A busy log needs narrowing. `StartTime` in the filter takes a date, and `(Get-Date).AddDays(-7)` is this time a week ago. Level 1 is Critical and 2 is Error.\n\nEach crash left three events: 6008 and 41 say that Windows went down badly, and 1001 says why. The pair from 2 December has no 1001 beside it, so that one wasn’t a stop error.',
            setup: IT5_CRASH, code: '$week = (Get-Date).AddDays(-7)\nGet-WinEvent -FilterHashtable @{\n  LogName = "System"; Level = 1,2; StartTime = $week\n} | Format-Table TimeCreated, Id, ProviderName' },
          { t: 'learn', h: 'Crashes among everything else',
            md: 'Reliability Monitor, which `perfmon /rel` opens, draws each day’s crashes, updates and installs on one chart, so you can see what changed just before the trouble started. The same records are here, newest first.\n\nOutlook crashed a minute before the first stop error. That could be chance, or an early sign of the same fault.',
            setup: IT5_CRASH, code: 'Get-CimInstance Win32_ReliabilityRecords |\n  Format-Table TimeGenerated, ProductName' },
          { t: 'blank', q: 'Show the stop errors, with their codes', code: 'Get-WinEvent -FilterHashtable @{LogName="System"; Id=___}', gaps: ['1001'],
            opts: ['1001', '41', '6008', '4740'],
            why: '41 and 6008 say that Windows went down badly, but not why. 4740 is an account locked out, from Level 4.' },
          { t: 'code', q: 'Sam says the PC “just restarts”. From the System log, show every stop error, event 1001, as a list of TimeCreated and Message. Then show every Critical and Error event since a week ago, as a table of TimeCreated, Id and ProviderName.', starter: ``, setup: IT5_CRASH, show: 'all',
            hint: 'The first is the card’s, without `-MaxEvents 1`. For the second, `$week = (Get-Date).AddDays(-7)`, then `Level = 1,2; StartTime = $week` in the filter.',
            sol: IT5_C1 + '\n$week = (Get-Date).AddDays(-7)\nGet-WinEvent -FilterHashtable @{\n  LogName = "System"; Level = 1,2; StartTime = $week\n} | Format-Table TimeCreated, Id, ProviderName' }
        ]
      },
      {
        id: 'it19l2', title: 'Memory, disks and patience', blurb: 'Testing hardware, and faults that come and go',
        steps: [
          { t: 'learn', h: 'One code, or several?',
            md: 'When a PC keeps crashing, line the codes up. The same code each time, naming the same driver, is that driver. A different code each time, blaming different things, suggests something underneath them all: memory first, then heat and power.\n\nBad memory changes what’s stored in it, so whatever happens to be using that spot is what falls over.' },
          { t: 'learn', h: 'Testing the memory',
            md: 'Windows can’t test memory it’s busy using, so the test runs before Windows starts. `mdsched` books it in a window. From the keyboard, `bcdedit /bootsequence` sets what starts next time, once only, and `{memdiag}` is the memory test. In PowerShell the braces need single quotes.\n\nThe result waits in the System log: event 1201 for no errors, 1202 for errors.',
            setup: '@ps\n@admin', code: 'bcdedit /bootsequence \'{memdiag}\'\nRestart-Computer\nGet-WinEvent -FilterHashtable @{\n  LogName = "System"; Id = 1201,1202\n} | Format-List TimeCreated, Id, Message' },
          { t: 'learn', h: 'Which stick is it?',
            md: 'An error means faulty memory, but not which stick. Shut down, pull the power, touch bare metal, and leave only one stick in. Test. Then the other, in the same slot. If neither fails alone, try each slot, since a slot can be the bad part.\n\nA pass isn’t proof. A fault that shows only when the PC is warm can slip past one test, so if everything still points to memory, test for longer, or swap in sticks you trust.' },
          { t: 'learn', h: 'A drive on its way out',
            md: '`Get-PhysicalDisk` reports what the drive says about itself. Healthy isn’t a promise, but Warning is worth believing. The counters add detail: read errors it couldn’t correct, and `Wear`, the share of an SSD’s life that’s been used up.\n\nEvent 7 in the System log is Windows finding a part of the drive it can’t read.',
            setup: '@ps\n@admin\n@disk failing', code: 'Get-PhysicalDisk |\n  Format-Table FriendlyName, HealthStatus\nGet-PhysicalDisk | Get-StorageReliabilityCounter' },
          { t: 'choice', q: 'A drive’s HealthStatus is Warning, and nobody has backed it up for a month. What comes first?',
            opts: ['Copy the files off it, before running any test or repair', 'Run `chkdsk` with `/r`, so that the bad parts are repaired', 'Restart the PC, in case Windows has made a mistake', 'Order a new drive, and carry on as usual until it comes'], a: 0,
            why: 'A long test makes a dying drive read every part of itself, and could be the last thing it does. Files first, then the new drive.' },
          { t: 'learn', h: 'Faults that come and go', fig: 'it-fault',
            md: 'The hardest tickets are the ones that behave when you’re watching. Don’t guess. Have the person write down each time: when, what they were doing, what they’d just plugged in or opened. Then look for what the times share.\n\nTry to make it happen, since a fault you can bring on is half solved. Change one thing only, then wait longer than its usual gap before you call it fixed.' },
          { t: 'choice', q: 'A PC has crashed about every three days. Yesterday you swapped its memory, and it hasn’t crashed since. What do you tell Sam?',
            opts: ['It looks good, but we’ll know in a week or more, so keep noting any crashes', 'It’s fixed: the memory was the fault, and the ticket can be closed today', 'It isn’t fixed, because a faulty PC would have crashed again by now', 'We’ll change the power supply too, so that both are certain to be new'], a: 0,
            why: 'One quiet day in a three-day pattern proves nothing. And with two parts changed at once, you’d never know which it was.' },
          { t: 'code', q: 'Sam’s files take an age to open, and some won’t. In this administrator’s PowerShell, show the drive as a table of FriendlyName and HealthStatus, then its reliability counters, then the disk’s errors, event 7 in the System log, as a table of TimeCreated and Message.', starter: ``, setup: '@ps\n@admin\n@disk failing', show: 'all',
            hint: '`Get-PhysicalDisk | Format-Table FriendlyName, HealthStatus`, `Get-PhysicalDisk | Get-StorageReliabilityCounter`, then `Get-WinEvent -FilterHashtable @{LogName="System"; Id=7} | Format-Table TimeCreated, Message`.',
            sol: 'Get-PhysicalDisk | Format-Table FriendlyName, HealthStatus\nGet-PhysicalDisk | Get-StorageReliabilityCounter\nGet-WinEvent -FilterHashtable @{LogName="System"; Id=7} |\n  Format-Table TimeCreated, Message' }
        ]
      },
      {
        id: 'it19l3', title: 'Build: three crashes in a week', blurb: 'Three stages: the pattern, the tests, the evidence', build: true,
        steps: [
          { t: 'learn', h: 'Ticket 1187: it restarts by itself',
            md: 'Sam’s PC has restarted by itself three times in a week. Nothing was installed or plugged in, and it’s still under warranty. If a part has failed, its maker will want evidence before sending a new one.\n\nYou have an administrator’s PowerShell on OFFICE-PC14. Three stages, and your commands carry over.',
            setup: IT5_CRASH, code: 'Get-ChildItem C:\\Windows\\Minidump' },
          { t: 'code', setup: IT5_CRASH, show: true,
            q: 'Stage 1. The pattern. Show all three stop errors from the System log, as a list of TimeCreated and Message, and compare their codes.', starter: ``,
            nudge: 'Stop errors have their own event number. It isn’t 41, which gives no reason.',
            hint: '`Get-WinEvent -FilterHashtable @{LogName="System"; Id=1001} | Format-List TimeCreated, Message`.',
            sol: IT5_C1 },
          { t: 'code', setup: IT5_CRASH, carry: true, show: 'all',
            q: 'Stage 2. Three different codes, so suspect the hardware underneath. Show the drive’s FriendlyName and HealthStatus as a table, to rule it out. Then book the memory test for the next restart, and restart.', starter: IT5_C1 + '\n',
            nudge: '`bcdedit` chooses what starts next time, once only. Mind the quotes round the braces.',
            hint: '`Get-PhysicalDisk | Format-Table FriendlyName, HealthStatus`, `bcdedit /bootsequence \'{memdiag}\'`, then `Restart-Computer`.',
            sol: IT5_C2 },
          { t: 'code', setup: IT5_CRASH, carry: true,
            q: 'Stage 3. The evidence. Show the memory test’s result, event 1202, as a list of TimeCreated and Message. Then save TimeCreated, Id and Message for the stop errors and the test, events 1001 and 1202, as `C:\\IT\\evidence.csv`, with no type line.', starter: IT5_C2 + '\n', show: 'all',
            nudge: '`Id` in the filter can be a list. Choose the columns with `Select-Object`, since the file needs objects, not a table for the screen.',
            hint: '`… Id=1202} | Format-List TimeCreated, Message`, then `… Id=1001,1202} | Select-Object TimeCreated, Id, Message | Export-Csv C:\\IT\\evidence.csv -NoTypeInformation`.',
            why: 'Three crashes, three codes, and a failed test: that’s a case for new memory under the warranty. Until it comes, find which stick is bad, and let Sam work on the good one.',
            sol: IT5_C2 + '\nGet-WinEvent -FilterHashtable @{LogName="System"; Id=1202} |\n  Format-List TimeCreated, Message\nGet-WinEvent -FilterHashtable @{LogName="System"; Id=1001,1202} |\n  Select-Object TimeCreated, Id, Message |\n  Export-Csv C:\\IT\\evidence.csv -NoTypeInformation' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'it20', title: 'The desk, and a new starter',
    lessons: [
      {
        id: 'it20l1', title: 'Running a help desk', blurb: 'What comes first, what was promised, and what if',
        steps: [
          { t: 'learn', h: 'What comes first?',
            md: 'Tickets arrive faster than they’re solved, so a desk needs a fair way to choose. Most use two questions. Impact: how many people, or how much of the business, does it stop? Urgency: how soon does it matter?\n\nTogether they give a priority. A card machine that’s down on a Saturday is high on both. A flickering second monitor is neither, however loudly it’s reported.' },
          { t: 'choice', q: 'Four tickets arrive together. Which one goes first?',
            opts: ['The shop’s till can’t take cards, and there’s a queue', 'The manager would like a bigger monitor before Friday', 'One person’s mouse is slow, though they can still work', 'Somebody asks how to change the font in their emails'], a: 0,
            why: 'It stops the whole shop from selling, and right now. Who’s asking doesn’t come into it.' },
          { t: 'learn', h: 'The queue is a list too',
            md: '`tickets.csv` is this week’s queue, saved from the desk’s software. `Group-Object` counts the rows that share a value. `-NoElement` leaves out the rows themselves, so all you see is the counts.',
            setup: IT5_PS, code: 'Import-Csv tickets.csv |\n  Group-Object Status -NoElement' },
          { t: 'learn', h: 'Is 9 more than 26?', oops: true,
            md: 'Hours is how long each ticket has been waiting. Everything in a CSV file is text, and text sorts letter by letter, so 9 comes after 51.\n\n`[int]` turns text into a whole number. `Sort-Object { [int]$_.Hours }` puts them in the order you meant.',
            setup: IT5_PS, code: 'Import-Csv tickets.csv |\n  Sort-Object Hours |\n  Format-Table Number, Hours' },
          { t: 'learn', h: 'What was promised: service levels',
            md: 'A service level agreement, SLA, says what the desk has promised: perhaps that a priority 1 ticket gets an answer within 15 minutes and is fixed within 4 hours, and a priority 4 within a week.\n\nIt helps both sides. People know when to expect you, and you know what can wait. If you’re going to miss one, say so before the time is up, not after.' },
          { t: 'learn', h: 'Changes, on purpose',
            md: 'Many faults start with somebody’s change. So before anything that could affect other people, write down what will change and why, who it touches, when it’s quietest, how you’ll test it, and how you’ll put it back. Somebody else agrees to it, and people are told.\n\nPutting it back is the part that gets skipped. If there’s no way back, take a backup, or don’t start.' },
          { t: 'order', q: 'The office’s router needs new firmware. Put the steps in order.',
            lines: ['Write down what will change, and why', 'Plan how to put it back', 'Get it agreed, and tell people when', 'Save the settings, then update', 'Test, and write down how it went'],
            why: 'The way back is planned before anybody agrees, because it’s one of the things they’re agreeing to.' },
          { t: 'learn', h: 'If it all goes: disaster recovery',
            md: 'Fire, flood, theft and ransomware do happen. A recovery plan answers two questions for each system. The recovery time objective, RTO: how long can we manage without it? The recovery point objective, RPO: how much work can we afford to lose?\n\nThe RPO sets how often you back up. The RTO sets how fast you must be able to restore. Neither is real until somebody has tried a restore, with a clock running.' },
          { t: 'choice', q: 'The bookings are backed up at midnight. The office says it can’t lose more than an hour’s bookings. What has to change?',
            opts: ['Back up at least every hour, because the RPO is an hour', 'Buy a faster server, because the RTO is an hour', 'Keep each night’s backup for longer than it’s kept now', 'Nothing: a backup every midnight already covers that'], a: 0,
            why: 'If the server failed at 4 in the afternoon, sixteen hours of bookings would be gone.' },
          { t: 'code', q: 'From `tickets.csv`: count the open tickets at each priority, with `-NoElement`, in order of priority. Then list the open tickets that have waited more than 24 hours, as a table of Number, Priority, Hours and Subject.', starter: ``, setup: IT5_PS, show: 'all',
            hint: '`Where-Object Status -eq Open`, `Group-Object Priority -NoElement`, then `Sort-Object Name`. For the second, `Where-Object { $_.Status -eq "Open" -and [int]$_.Hours -gt 24 }`.',
            sol: '$open = Import-Csv tickets.csv | Where-Object Status -eq Open\n$open | Group-Object Priority -NoElement | Sort-Object Name\n$open | Where-Object { [int]$_.Hours -gt 24 } |\n  Format-Table Number, Priority, Hours, Subject' }
        ]
      },
      {
        id: 'it20l2', title: 'Starters, leavers and trust', blurb: 'New accounts, old ones, and other people’s data',
        steps: [
          { t: 'learn', h: 'An account for a starter',
            md: '`New-ADUser` makes a domain account. It takes many options, so put them in a hash first, `$new = @{ … }`, and hand it over with `@new`. That’s called splatting: each key becomes an option.\n\n`Path` says where the account goes: the Staff unit, in the domain office.example.',
            setup: '@domain\n@ps\n@admin', code: 'Enter-PSSession DC01\n$new = @{\n  Name              = "Leon Marsh"\n  GivenName         = "Leon"\n  Surname           = "Marsh"\n  SamAccountName    = "leon"\n  UserPrincipalName = "leon@office.example"\n  Path = "OU=Staff,DC=office,DC=example"\n}\nNew-ADUser @new\nGet-ADUser leon' },
          { t: 'learn', h: 'Off until it has a password', oops: true,
            md: 'The new account says `Enabled : False`. It was made with no password, and a domain won’t switch on an account that has none.\n\nThe message talks about length and complexity, because an empty password fails both.',
            setup: '@domain\n@ps\n@admin', code: 'Enter-PSSession DC01\nNew-ADUser -Name "Leon Marsh" -SamAccountName leon\nEnable-ADAccount -Identity leon' },
          { t: 'learn', h: 'A password, then switch it on',
            md: 'Set a temporary password with `Set-ADAccountPassword -Reset`, which asks for it twice. Make it one they must change, as you did for Jo in Level 4, so that nobody but them knows it for long. Then `Enable-ADAccount`.',
            setup: '@domain\n@ps\n@admin', code: 'Enter-PSSession DC01\nNew-ADUser -Name "Leon Marsh" -SamAccountName leon\nSet-ADAccountPassword -Identity leon -Reset\nTemp-7194-Fern\nTemp-7194-Fern\nSet-ADUser -Identity leon -ChangePasswordAtLogon $true\nEnable-ADAccount -Identity leon\nGet-ADUser leon | Format-Table Name, Enabled' },
          { t: 'learn', h: 'What they can open: groups',
            md: 'Give access to groups, then put people in them, as in Level 3. A starter in the right group can open what the team opens, and nothing else.\n\nDon’t copy the access of whoever sat there before. People gather access over the years, and a copy hands all of it on.',
            setup: '@domain\n@ps\n@admin\n@leaver', code: 'Enter-PSSession DC01\nAdd-ADGroupMember -Identity "Front Desk" -Members sam\nGet-ADGroupMember "Front Desk" | Format-Table name' },
          { t: 'learn', h: 'Leavers: off, not gone',
            md: 'On somebody’s last day, `Disable-ADAccount` switches their account off, at the time their manager says. Don’t delete it yet. Their files and emails may be needed, and a deleted account’s name on a file becomes a string of numbers.\n\nThen the rest: phone and laptop back, shared passwords changed, and a date to delete the account, once somebody has taken over the work.' },
          { t: 'choice', q: 'Alex left on Friday. On Monday a manager asks you to delete Alex’s account at once, “to be safe”. What’s the better plan?',
            opts: ['Disable it now, and delete it on an agreed date, once the files are handed over', 'Delete it now, since a new one with the same name would get everything back', 'Leave it alone until somebody notices it being used, and then change the password', 'Give the password to the manager, so that they can sign in and fetch the files'], a: 0,
            why: 'Disabled is just as safe: nobody can sign in. A new account with the same name is a different account, and can’t open the old one’s files.' },
          { t: 'learn', h: 'Other people’s data',
            md: 'An administrator can open almost anything, and that’s a reason not to. Look only at what the job needs, ask before you open somebody’s files, and don’t repeat what you saw.\n\nIn the UK that’s also law. Under the UK GDPR, if people’s personal data is lost, stolen or seen by the wrong person, and that could harm them, the business must tell the data protection regulator, long known as the ICO, within 72 hours of finding out. So tell whoever is responsible at once, even if it was your mistake.' },
          { t: 'learn', h: 'PCs leave too',
            md: 'Deleting files, or a quick format, leaves the data where a free program can find it. If the drive was encrypted with BitLocker, the National Cyber Security Centre says a factory reset, which destroys the keys, is enough for most devices: what’s left can’t be read.\n\nWithout encryption, the whole drive has to be overwritten, or destroyed. That’s one more reason to switch BitLocker on the day a PC arrives. Write down its serial number, and what was done.' },
          { t: 'blank', q: 'Hand every key in `$new` to the command, as an option', code: 'New-ADUser ___', gaps: ['@new'],
            opts: ['@new', '$new', '-new', '&new'],
            why: '`$new` would hand over one hash, as if it were the name. `@new` spreads it out into options.' },
          { t: 'code', q: 'Alex Reid leaves today. Open a session on DC01. Show the groups that Alex is in, as a table of name, so that they’re on record. Switch Alex’s account off, without deleting it, then show its Name and Enabled as a table. Stay in the session.', starter: ``, setup: '@domain\n@ps\n@admin\n@leaver', show: 'all',
            hint: '`Enter-PSSession DC01`, `Get-ADPrincipalGroupMembership Alex | Format-Table name`, `Disable-ADAccount -Identity Alex`, then `Get-ADUser Alex | Format-Table Name, Enabled`.',
            sol: 'Enter-PSSession DC01\nGet-ADPrincipalGroupMembership Alex | Format-Table name\nDisable-ADAccount -Identity Alex\nGet-ADUser Alex | Format-Table Name, Enabled' }
        ]
      },
      {
        id: 'it20l3', title: 'Build: from the box to the desk', blurb: 'Three stages: the PC, its programs, and Priya’s account', build: true,
        steps: [
          { t: 'learn', h: 'Priya starts tomorrow',
            md: 'Ticket 1186: Priya Shah joins the Accounts Team in the morning. A new PC has come out of its box with the name its maker gave it, in no domain, with no office programs. You’ve plugged in the network cable, copied `C:\\IT` across, and opened PowerShell as an administrator.\n\nEverything in these three stages is something you’ve done before, on this course. Your commands carry over.',
            setup: IT5_NEW, code: 'hostname\nImport-Csv starters.csv' },
          { t: 'code', setup: IT5_NEW,
            q: 'Stage 1. The PC. With one command, join the domain office.example and take the new name OFFICE-PC17. Then restart, so that both happen.', starter: ``,
            nudge: '`Add-Computer` can do both: one option for the domain, and one for the new name.',
            hint: '`Add-Computer -DomainName office.example -NewName OFFICE-PC17`, then `Restart-Computer`.',
            sol: IT5_N1 },
          { t: 'code', setup: IT5_NEW, carry: true,
            q: 'Stage 2. Its programs. The restart left you in another folder. Install everything in `C:\\IT\\office-apps.json`, agreeing to the terms in advance, then bring Defender’s signatures up to date.', starter: IT5_N1 + '\n',
            nudge: 'Give the file’s whole path, or go to `C:\\IT` first.',
            hint: '`winget import -i C:\\IT\\office-apps.json --accept-package-agreements --accept-source-agreements`, then `Update-MpSignature`.',
            sol: IT5_N2 },
          { t: 'code', setup: IT5_NEW, carry: true,
            q: 'Stage 3. Priya’s account. In a session on DC01, make an account for Priya Shah in the Staff unit, like Leon’s: SamAccountName `priya`, UserPrincipalName `priya@office.example`. Put it in the Accounts Team group, give it the password `Temp-5528-Plum`, to be changed at the first sign-in, and switch it on. Then leave the session.', starter: IT5_N2 + '\n',
            nudge: 'Password first, then switch it on. `Set-ADAccountPassword` asks for the password twice, each on a line of its own.',
            hint: '`$new = @{ … }`, with Name, SamAccountName, UserPrincipalName and `Path = "OU=Staff,DC=office,DC=example"`, and `New-ADUser @new`, `Add-ADGroupMember -Identity "Accounts Team" -Members priya`, `Set-ADAccountPassword -Identity priya -Reset`, `Set-ADUser -Identity priya -ChangePasswordAtLogon $true`, `Enable-ADAccount -Identity priya`, then `exit`.',
            why: 'Tomorrow Priya sits down, signs in, chooses a password and starts work. That completes Level 5, and the IT support course.',
            sol: IT5_N2 + '\nEnter-PSSession DC01\n$new = @{\n  Name              = "Priya Shah"\n  GivenName         = "Priya"\n  Surname           = "Shah"\n  SamAccountName    = "priya"\n  UserPrincipalName = "priya@office.example"\n  Path = "OU=Staff,DC=office,DC=example"\n}\nNew-ADUser @new\nAdd-ADGroupMember -Identity "Accounts Team" -Members priya\nSet-ADAccountPassword -Identity priya -Reset\nTemp-5528-Plum\nTemp-5528-Plum\nSet-ADUser -Identity priya -ChangePasswordAtLogon $true\nEnable-ADAccount -Identity priya\nexit' }
        ]
      }
    ]
  }
);
