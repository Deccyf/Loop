// Tests for Level 5 of the practice Windows PC (sim-win.js): PowerShell's functions, try and catch, objects and CSV files; winget;
// Invoke-Command on the office's other PCs; stop codes, a drive's health and the memory test; new accounts, groups and leavers on DC01;
// and a new PC, renamed and joined to the domain:  node t_it5.js
const W = require('./sim-win.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 700) + '\n  want: ' + want); } };
const run = (code, setup, live) => W.run(code, { setup: setup || '', live: !!live });
const tidy = s => String(s).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, '');
const last = (code, setup) => { const r = run(code, setup === undefined ? PS : setup); return tidy(r.outs[r.outs.length - 1]); };
const err = (code, setup) => String(run(code, setup === undefined ? PS : setup).err || '');
const PS = '@ps\n@admin\n@it\n@cd C:\\IT', FLEET = '@ps\n@admin\n@it\n@fleet\n@cd C:\\IT', CRASH = '@ps\n@admin\n@it\n@crash', DOM = '@domain\n@ps\n@admin\n@leaver', NEW = '@ps\n@admin\n@it\n@newpc\n@cd C:\\IT';
const DC = 'Enter-PSSession DC01\n';

// functions
t('a function hands back what it outputs', last('function Get-Two { 1; 2 }\n(Get-Two).Count'), '2');
t('parameters by name', last('function F { param($A, $B) "$A-$B" }\nF -B 2 -A 1'), '1-2');
t('parameters by position', last('function F { param($A, $B) "$A-$B" }\nF 1 2'), '1-2');
t('a mixture', last('function F { param($A, $B) "$A-$B" }\nF 2 -A 1'), '1-2');
t('a shortened name', last('function F { param($First) "$First!" }\nF -Fi Jo'), 'Jo!');
t('parameters in brackets after the name', last('function F($A, $B) { "$A-$B" }\nF 1 2'), '1-2');
t('a default', last('function F { param($A = "none") $A }\nF'), 'none');
t('brackets and a comma make one list', last('function F { param($A, $B) "[$A][$B]" }\nF("x", "y")'), '[x y][]');
t('[int] changes the type', last('function F { param([int]$A) $A + 1 }\nF "4"'), '5');
t('[int] refuses a word', err('function F { param([int]$A) $A }\nF four'), /Cannot process argument transformation on parameter 'A'\.\s+Cannot convert value "four" to type "System\.Int32"/);
t('[switch]', last('function F { param([switch]$Loud) if ($Loud) { "HI" } else { "hi" } }\nF -Loud'), 'HI');
t('ValidateSet refuses the rest', err('function F { param([ValidateSet("a","b")]$X) $X }\nF c'), /does not belong to the set "a,b"/);
t('Mandatory asks, and the practice PC says so', last('function F { param([Parameter(Mandatory)]$X) $X }\nF'), /PowerShell would ask for X here/);
t('a parameter it hasn’t got', err('function F { [CmdletBinding()] param($A) $A }\nF -B 1'), /A parameter cannot be found that matches parameter name 'B'/);
t('$args', last('function F { $args.Count }\nF a b c'), '3');
t('return ends it', last('function F { "a"; return "b"; "c" }\n(F) -join ""'), 'ab');
t('its variables stay inside', last('function F { $x = 2 }\n$x = 1\nF\n$x'), '1');
t('it can see yours', last('function F { "$x!" }\n$x = 1\nF'), '1!');
t('a function that calls another', last('function A { 2 }\nfunction B { (A) * 3 }\nB'), '6');
t('a function’s error says where', err('function F { Get-Service Nope }\nF'), /Cannot find any service with service name 'Nope'/);
t('over several lines, with >> for each', run('function F {\n  "x"\n}\nF', PS).screen, />> {3}"x"\n>> \}\nPS C:\\IT> F\nx/);
t('a half-typed function waits for more', run('function F {', PS, true).screen, />> ?$/);

// loops and choices
t('while', last('$i = 0; while ($i -lt 3) { $i++ }; $i'), '3');
t('do until', last('$i = 0; do { $i++ } until ($i -ge 4); $i'), '4');
t('for', last('$s = 0; for ($i = 1; $i -le 4; $i++) { $s += $i }; $s'), '10');
t('break and continue', last('$o = foreach ($i in 1..9) { if ($i -eq 2) { continue }; if ($i -eq 5) { break }; $i }; $o -join ","'), '1,3,4');
t('switch', last('switch ("b") { "a" { 1 } "b" { 2 } default { 3 } }'), '2');
t('switch, default', last('switch ("z") { "a" { 1 } default { 3 } }'), '3');
t('a loop that never ends is stopped', last('while ($true) { $i = 1 }'), /gone round 5,000 times/);
t('+= on a list', last('$l = @(); $l += 1; $l += 2; $l.Count'), '2');
t('+= on text', last('$s = "a"; $s += "b"; $s'), 'ab');
t('-join, -split, -replace', last('("a b" -split " ") -join "-" -replace "b", "c"'), 'a-c');
t('-f with hexadecimal', last('"0x{0:X8}" -f 159'), '0x0000009F');
t('-f with places and thousands', last('"{0:N1} of {1:N0}" -f 44.94, 12345'), '44.9 of 12,345');
t('a comment in a block', last('function F {\n  # says hi\n  "hi"\n}\nF'), 'hi');
t('a block comment', last('<# a\nb #>\n"ok"'), 'ok');

// try, catch and throw
t('catch gets an error that stops', last('try { Get-Service Nope -ErrorAction Stop } catch { "no: $($_.Exception.Message)" }'), 'no: Cannot find any service with service name \'Nope\'.');
t('and not one that doesn’t', last('try { Get-Service Nope } catch { "no" }'), /^Get-Service : Cannot find any service/);
t('$ErrorActionPreference does it too', last('$ErrorActionPreference = "Stop"\ntry { Get-Service Nope } catch { "no" }'), 'no');
t('SilentlyContinue hides it', last('Get-Service Nope -ErrorAction SilentlyContinue'), '');
t('finally always runs', last('try { 1/0 } catch { "c" } finally { "f" }'), 'c\nf');
t('dividing by zero is caught', last('try { 1/0 } catch { "$_" }'), 'Attempted to divide by zero.');
t('throw, caught', last('try { throw "no PCs" } catch { "$_" }'), 'no PCs');
t('throw, not caught', err('throw "no PCs"'), /^no PCs\nAt line:1 char:1\n\+ throw "no PCs"[\s\S]*OperationStopped: \(no PCs:String\) \[\], RuntimeException/);
t('a try waits for its catch', run('try { 1 }', PS, true).screen, />> ?$/);
t('try with no catch', err('try { 1 }\n"x"'), /The Try statement is missing its Catch or Finally block/);

// objects of your own
t('an object, in the order written', last('[PSCustomObject]@{ Zed = 1; Abe = 2 }'), 'Zed Abe\n--- ---\n  1   2');
t('a command as a value', last('[PSCustomObject]@{ Day = Get-Date -Format yyyy-MM-dd }'), 'Day\n---\n2026-12-09');
t('changing a property', last('$o = [PSCustomObject]@{ A = 1 }\n$o.A = 5\n$o.A'), '5');
t('a property it hasn’t got', err('$o = [PSCustomObject]@{ A = 1 }\n$o.B = 5'), /The property 'B' cannot be found on this object/);
t('a hash as Name and Value', last('@{ Two = 2 }'), /^Name {27}Value\n---- {27}-----\nTwo {28}2$/);
t('five properties make a list', last('[PSCustomObject]@{ A=1; B=2; C=3; D=4; E=5 }'), /^A : 1\nB : 2/);
t('a table leaves the practice PC’s notes out of a variable', last('$m = Get-MpComputerStatus\n$m.AntivirusSignatureAge'), '1');

// CSV files
t('Import-Csv', last('Import-Csv starters.csv | Select-Object -First 1'), 'First Last Team          PC\n----- ---- ----          --\nPriya Shah Accounts Team OFFICE-PC17');
t('everything in one is text', last('Import-Csv tickets.csv | Sort-Object Hours | Select-Object -Last 1 -ExpandProperty Hours'), '9');
t('[int] makes a number of it', last('Import-Csv tickets.csv | Sort-Object { [int]$_.Hours } | Select-Object -Last 1 -ExpandProperty Hours'), '51');
t('a file that isn’t there', err('Import-Csv nope.csv'), /Could not find file 'C:\\IT\\nope\.csv'\.[\s\S]*FileOpenFailure,Microsoft\.PowerShell\.Commands\.ImportCsvCommand/);
t('Export-Csv quotes everything', last('[PSCustomObject]@{ A = 1; B = "x, y" } | Export-Csv o.csv -NoTypeInformation\nGet-Content o.csv'), '"A","B"\n"1","x, y"');
t('and writes a type line without the switch', last('Import-Csv pcs.csv | Select-Object PC | Export-Csv o.csv\nGet-Content o.csv -TotalCount 2'), '#TYPE Selected.System.Management.Automation.PSCustomObject\n"PC"');
t('there and back', last('Import-Csv pcs.csv | Export-Csv o.csv -NoTypeInformation\n(Import-Csv o.csv | Where-Object PC -eq OFFICE-PC15).Serial'), 'B2LK8T3');
t('a quote inside a value', last('[PSCustomObject]@{ A = \'5" bolt\' } | Export-Csv o.csv -NoTypeInformation\n(Import-Csv o.csv).A'), '5" bolt');
t('-Append adds rows, not names', last('[PSCustomObject]@{ A = 1 } | Export-Csv o.csv -NoTypeInformation\n[PSCustomObject]@{ A = 2 } | Export-Csv o.csv -NoTypeInformation -Append\nGet-Content o.csv'), '"A"\n"1"\n"2"');
t('Format-Table first saves its layout instead', last('Import-Csv pcs.csv | Format-Table | Export-Csv o.csv -NoTypeInformation\nGet-Content o.csv -TotalCount 1').indexOf('Serial'), -1);
t('a folder that isn’t there', err('Import-Csv pcs.csv | Export-Csv C:\\Nope\\o.csv'), /Could not find a part of the path 'C:\\Nope\\o\.csv'/);
t('ConvertTo-Csv shows it', last('Import-Csv pcs.csv | Select-Object PC -First 1 | ConvertTo-Csv -NoTypeInformation'), '"PC"\n"OFFICE-PC14"');
t('Group-Object -NoElement', last('Import-Csv tickets.csv | Group-Object Status -NoElement'), 'Count Name\n----- ----\n    5 Open\n    3 Closed');
t('Group-Object keeps the rows', last('(Import-Csv tickets.csv | Group-Object Status)[1].Group.Count'), '3');
t('Get-Date -Format', last('Get-Date -Format "dddd d MMMM yyyy, HH:mm"'), 'Wednesday 9 December 2026, 09:14');
t('AddDays', last('(Get-Date).AddDays(-10).ToString("dd/MM/yyyy")'), '29/11/2026');

// a script with a function in it, as the project asks for
t('a script that writes a report', last('Set-Content report.ps1 @\'\nfunction Get-Report {\n  $v = Get-Volume -DriveLetter C\n  $m = Get-MpComputerStatus\n  [PSCustomObject]@{\n    PC = $env:COMPUTERNAME\n    Day = Get-Date -Format yyyy-MM-dd\n    FreeGB = [math]::Round($v.SizeRemaining / 1GB)\n    Age = $m.AntivirusSignatureAge\n  }\n}\nGet-Report | Export-Csv report.csv -NoTypeInformation\n\'@\nSet-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force\n.\\report.ps1\n(Import-Csv report.csv).PC'), 'OFFICE-PC14');
t('a script with parameters', last('Set-Content hi.ps1 \'param($Who) "Hi $Who"\'\nSet-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force\n.\\hi.ps1 -Who Jo'), 'Hi Jo');

// winget
t('search', last('winget search vlc'), 'Name             Id           Version Source\n--------------------------------------------\nVLC media player VideoLAN.VLC 3.0.21  winget');
t('search finds nothing', last('winget search photoshop'), 'No package found matching input criteria.');
t('install, more than one', last('winget install zip'), /^Multiple packages found matching input criteria\. Please refine the input\.\nName/);
t('install by ID', last('winget install --id Greenshot.Greenshot -e'), /^Found Greenshot \[Greenshot\.Greenshot\] Version 1\.3\.301\n[\s\S]*Successfully verified installer hash\nStarting package install\.\.\.\nSuccessfully installed$/);
t('an exact ID minds its capitals', last('winget install --id greenshot.greenshot -e'), 'No package found matching input criteria.');
t('without -e it doesn’t', last('winget install --id greenshot.greenshot'), /Successfully installed$/);
t('installed already, and current', last('winget install --id Greenshot.Greenshot -e\nwinget install --id Greenshot.Greenshot -e'), /^Found an existing package already installed\. Trying to upgrade the installed package\.\.\.\nNo available upgrade found\./);
t('two behind', last('winget upgrade'), /2 upgrades available\.$/);
t('upgrade --all', last('winget upgrade --all\nwinget upgrade'), 'No installed package found matching input criteria.');
t('uninstall', last('winget uninstall --id 7zip.7zip -e\nwinget list 7zip'), 'No installed package found matching input criteria.');
t('Microsoft 365 is left alone', last('winget uninstall --name "Microsoft 365"'), /Leave that one alone/);
t('offline', last('winget search vlc', '@ps\n@admin\n@internet down'), /Failed when searching source/);
t('an option it hasn’t got', last('winget list --banana'), 'Argument name was not recognized for the current command: \'--banana\'');
t('export lists what has a source', last('winget export -o a.json\nGet-Content a.json'), /"PackageIdentifier" : "7zip\.7zip"\n {8}\},\n {8}\{\n {10}"PackageIdentifier" : "VideoLAN\.VLC"\n {8}\}\n {6}\]/);
t('import installs a list', last('winget import -i office-apps.json\n(winget list Notepad++).Length -gt 0'), 'True');
t('import --no-upgrade leaves what’s there', last('winget import -i office-apps.json --no-upgrade'), /^Package is already installed: 7zip\.7zip\n\nPackage is already installed: VideoLAN\.VLC\n\n\(3\/4\) Found Notepad\+\+/);
t('import, no such file', last('winget import -i nope.json'), 'File does not exist: nope.json');
t('it works in Command Prompt too', tidy(run('winget search steam', '@admin').outs[0]), /Valve\.Steam/);

// the office's other PCs
t('two PCs answer', last('Invoke-Command -ComputerName RECEPTION-PC, OFFICE-PC15 -ScriptBlock { hostname }', FLEET), 'RECEPTION-PC\nOFFICE-PC15');
t('by position', last('Invoke-Command RECEPTION-PC { $env:COMPUTERNAME }', FLEET), 'RECEPTION-PC');
t('objects say where they came from', last('(Invoke-Command RECEPTION-PC { Get-Service Spooler }).PSComputerName', FLEET), 'RECEPTION-PC');
t('the one that’s off', err('Invoke-Command OFFICE-PC16 { hostname }', FLEET), /^\[OFFICE-PC16\] Connecting to remote server OFFICE-PC16 failed with the following error message : WinRM cannot complete\nthe operation\.[\s\S]*WinRMOperationTimeout,PSSessionStateBroken/);
t('and it doesn’t answer a ping', last('Test-Connection OFFICE-PC16 -Count 1 -Quiet', FLEET), 'False');
t('though the others do', last('Test-Connection RECEPTION-PC -Count 1 -Quiet', FLEET), 'True');
t('a name nobody has', err('Invoke-Command NOPE-PC { hostname }', FLEET), /the server name cannot be\s+resolved[\s\S]*ComputerNotFound/);
t('not an administrator', err('Invoke-Command RECEPTION-PC { hostname }', '@ps\n@it\n@fleet'), /failed with the following error message : Access is denied\.[\s\S]*AccessDenied/);
t('your variables stay at home', last('$n = "Spooler"\nInvoke-Command RECEPTION-PC { "[$n]" }', FLEET), '[]');
t('unless $using: takes them', last('$n = "Spooler"\nInvoke-Command RECEPTION-PC { "[$using:n]" }', FLEET), '[Spooler]');
t('-ArgumentList', last('Invoke-Command RECEPTION-PC { param($a) "$a!" } -ArgumentList hi', FLEET), 'hi!');
t('a function sent along', last('function Get-Hi { "hi from $env:COMPUTERNAME" }\nInvoke-Command OFFICE-PC15 ${function:Get-Hi}', FLEET), 'hi from OFFICE-PC15');
t('an error over there names the PC', err('Invoke-Command RECEPTION-PC { Get-Service Nope }', FLEET), /^Cannot find any service with service name 'Nope'\.[\s\S]*\+ PSComputerName +: RECEPTION-PC/);
t('caught with -ErrorAction Stop', last('try { Invoke-Command OFFICE-PC16 { 1 } -ErrorAction Stop } catch { "off" }', FLEET), 'off');
t('and not without', /^\[OFFICE-PC16\]/.test(last('try { Invoke-Command OFFICE-PC16 { 1 } } catch { "off" }', FLEET)), true);
t('a change is made there, and not here', last('Invoke-Command OFFICE-PC15 { Set-NetFirewallProfile -Profile Domain -Enabled True }\nInvoke-Command OFFICE-PC15 { (Get-NetFirewallProfile -Profile Domain).Enabled }', FLEET), 'True');
t('RECEPTION-PC’s signatures are old', last('Invoke-Command RECEPTION-PC { (Get-MpComputerStatus).AntivirusSignatureAge }', FLEET), '9');
t('and can be brought up to date', last('Invoke-Command RECEPTION-PC { Update-MpSignature }\nInvoke-Command RECEPTION-PC { (Get-MpComputerStatus).AntivirusSignatureAge }', FLEET), '0');
t('this PC is itself afterwards', last('Invoke-Command RECEPTION-PC { hostname }\nhostname', FLEET), 'OFFICE-PC14');
t('DC01 too', last('Invoke-Command DC01 { (Get-ADUser jo).Name }', FLEET), 'Jo Patel');
t('without a fleet, no other PCs', err('Invoke-Command RECEPTION-PC { hostname }'), /ComputerNotFound/);

// hard faults
t('three stop errors', last('(Get-WinEvent -FilterHashtable @{LogName="System"; Id=1001}).Count', CRASH), '3');
t('the newest is 0x0000003b', last('(Get-WinEvent -FilterHashtable @{LogName="System"; Id=1001} -MaxEvents 1).Message', CRASH), /^The computer has rebooted from a bugcheck\. {2}The bugcheck was: 0x0000003b \(/);
t('StartTime leaves out what’s older', last('(Get-WinEvent -FilterHashtable @{LogName="System"; Id=1001; StartTime=(Get-Date).AddDays(-3)}).Count', CRASH), '2');
t('Level can be a list', last('(Get-WinEvent -FilterHashtable @{LogName="System"; Level=1,2; StartTime=(Get-Date).AddDays(-1)}).Count', CRASH), '3');
t('three minidumps', last('(Get-ChildItem C:\\Windows\\Minidump).Count', CRASH), '3');
t('no stop errors on a well PC', err('Get-WinEvent -FilterHashtable @{LogName="System"; Id=1001}'), /No events were found that match/);
t('Win32_ReliabilityRecords', last('Get-CimInstance Win32_ReliabilityRecords | Where-Object ProductName -eq Windows | Measure-Object | Select-Object -ExpandProperty Count', CRASH), '3');
t('a healthy drive', last('(Get-PhysicalDisk).HealthStatus'), 'Healthy');
t('a failing one', last('(Get-PhysicalDisk).HealthStatus', '@ps\n@disk failing'), 'Warning');
t('its counters', last('(Get-PhysicalDisk | Get-StorageReliabilityCounter).Wear', '@ps\n@admin\n@disk failing'), '96');
t('which need an administrator', err('Get-PhysicalDisk | Get-StorageReliabilityCounter', '@ps'), /Access denied/);
t('bad blocks in the log', last('(Get-WinEvent -FilterHashtable @{LogName="System"; Id=7} -MaxEvents 1).Message', '@ps\n@admin\n@disk failing'), 'The device, \\Device\\Harddisk0\\DR0, has a bad block.');
t('the memory test is booked', last('bcdedit /bootsequence \'{memdiag}\''), 'The operation completed successfully.');
t('braces need quotes in PowerShell', last('bcdedit /bootsequence {memdiag}'), /the name needs quotes/);
t('and not in Command Prompt', tidy(run('bcdedit /bootsequence {memdiag}', '@admin').outs[0]), 'The operation completed successfully.');
t('it needs an administrator', last('bcdedit /bootsequence \'{memdiag}\'', '@ps'), 'The boot configuration data store could not be opened.\nAccess is denied.');
t('it runs at the restart, and passes', last('bcdedit /bootsequence \'{memdiag}\'\nRestart-Computer\n(Get-WinEvent -FilterHashtable @{LogName="System"; Id=1201}).Message'), 'The Windows Memory Diagnostic tested the computer\'s memory and detected no errors');
t('or fails, with bad memory', last('bcdedit /bootsequence \'{memdiag}\'\nRestart-Computer\n(Get-WinEvent -FilterHashtable @{LogName="System"; Id=1202}).Message', CRASH), /detected hardware errors/);
t('once only', last('bcdedit /bootsequence \'{memdiag}\'\nRestart-Computer\nRestart-Computer\n(Get-WinEvent -FilterHashtable @{LogName="System"; Id=1201}).Count'), '1');

// accounts on DC01
const NEWU = '$new = @{\n  Name = "Leon Marsh"\n  SamAccountName = "leon"\n  Path = "OU=Staff,DC=office,DC=example"\n}\nNew-ADUser @new\n';
t('New-ADUser prints nothing', last(DC + NEWU, DOM), '');
t('and the account is off', last(DC + NEWU + '(Get-ADUser leon).Enabled', DOM), 'False');
t('it can’t go on without a password', err(DC + NEWU + 'Enable-ADAccount leon', DOM), /The password does not meet the length, complexity, or history requirement/);
t('and can with one', last(DC + NEWU + 'Set-ADAccountPassword leon -Reset\nTemp-7194-Fern\nTemp-7194-Fern\nEnable-ADAccount leon\n(Get-ADUser leon).Enabled', DOM), 'True');
t('two of the same name', err(DC + 'New-ADUser -Name "Jo Patel" -SamAccountName jo', DOM), /The specified account already exists[\s\S]*ActiveDirectoryServer:1316/);
t('a place that isn’t there', err(DC + 'New-ADUser -Name X -Path "OU=Sales,DC=office,DC=example"', DOM), /Directory object not found/);
t('with no Path it goes in Users', last(DC + 'New-ADUser -Name X\n(Get-ADUser X).DistinguishedName', DOM), 'CN=X,CN=Users,DC=office,DC=example');
t('groups someone is in', last(DC + '(Get-ADPrincipalGroupMembership Alex).name -join ";"', DOM), 'Domain Users;Accounts Team;Front Desk');
t('who’s in a group', last(DC + '(Get-ADGroupMember "Front Desk").name -join ";"', DOM), 'Jo Patel;Alex Reid');
t('Add-ADGroupMember', last(DC + 'Add-ADGroupMember "Front Desk" sam\n(Get-ADGroupMember "Front Desk").SamAccountName -contains "sam"', DOM), 'True');
t('a group that isn’t there', err(DC + 'Add-ADGroupMember Sales sam', DOM), /Cannot find an object with identity: 'Sales' under: 'DC=office,DC=example'/);
t('Remove-ADGroupMember asks first', last(DC + 'Remove-ADGroupMember "Front Desk" Alex\nY\n(Get-ADGroupMember "Front Desk").Count', DOM), '1');
t('Disable-ADAccount', last(DC + 'Disable-ADAccount Alex\n(Get-ADUser Alex).Enabled', DOM), 'False');
t('these run on DC01, not here', err('New-ADUser -Name X', DOM), /is not recognized as the name of a cmdlet/);

// a new PC
t('straight from the box', last('hostname', NEW), 'DESKTOP-4K7QJ2M');
t('in no domain', last('dsregcmd /status', NEW), /DomainJoined : NO/);
t('with no office programs', /VLC|Rota/.test(last('winget list', NEW)), false);
t('Rename-Computer waits for a restart', last('Rename-Computer -NewName OFFICE-PC17\nhostname', NEW), 'DESKTOP-4K7QJ2M');
t('and then it’s done', last('Rename-Computer -NewName OFFICE-PC17\nRestart-Computer\nhostname', NEW), 'OFFICE-PC17');
t('a name with a space', err('Rename-Computer -NewName "Office PC"', NEW), /not properly formatted/);
t('Add-Computer joins at the restart', last('Add-Computer -DomainName office.example -NewName OFFICE-PC17\nRestart-Computer\ndsregcmd /status', NEW), /DomainJoined : YES/);
t('and the name changes with it', last('Add-Computer -DomainName office.example -NewName OFFICE-PC17\nRestart-Computer\nwhoami; hostname', NEW), 'office\\itadmin\nOFFICE-PC17');
t('a domain that isn’t there', err('Add-Computer -DomainName shop.example', NEW), /failed to join domain 'shop\.example' from its\s+current workgroup 'WORKGROUP'[\s\S]*FailToJoinDomainFromWorkgroup/);
t('not an administrator', err('Add-Computer -DomainName office.example', '@ps\n@newpc'), /Access is denied/);
t('once joined, DC01 can be reached', last('Add-Computer -DomainName office.example\nRestart-Computer\n' + DC + 'hostname', NEW), 'DC01');
t('the next run starts afresh', last('hostname'), 'OFFICE-PC14');

// help
t('Get-Help knows the new ones', last('Get-Help Import-Csv'), /comma|character-separated value/);
t('the help sheet lists what a task used', W.help('winget list\nImport-Csv starters.csv\n' + DC, FLEET).join('\n'), /winget list[\s\S]*Import-Csv/);

// nothing typed makes the practice PC itself fall over
['try {', '}', 'catch { }', 'function', 'function X', 'param(', '@{', '[PSCustomObject]', '[PSCustomObject]@{ A = }', 'Invoke-Command', 'Invoke-Command -ComputerName', 'Import-Csv', '$x += ', '@new', 'New-ADUser @nothing', 'winget', 'winget install', 'winget --version', 'Export-Csv', '1..3 | Export-Csv',
  'Group-Object', '"{0}" -f', '$a.b.c = 1', '$null.x', '& { 1 }', '& "hostname"', '. nope', 'switch', 'for (;;) { break }', 'do { } while ($false)', 'Get-Date -Format', '(Get-Date).AddDays()', 'bcdedit', 'Get-StorageReliabilityCounter', 'Rename-Computer', 'Add-Computer', '${function:Nope}', 'Invoke-Command RECEPTION-PC ${function:Nope}'].forEach(c => {
  n++; try { run(c, FLEET); run(c, FLEET, true); run(DC + c, FLEET); } catch (e) { bad++; console.log('FAIL throws on ' + JSON.stringify(c) + ': ' + e.message.split('\n')[0] + ' ' + (e.stack.split('\n')[1] || '')); }
});

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
