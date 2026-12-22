// The PowerShell course's Level 4 on its practice PC:  node t_ps4.js
// Asking sites for data and sending it, a clock that moves on without anybody waiting, the registry, CIM, other PCs, jobs, saved sign-ins,
// transcripts, #Requires, web pages, drives that aren't there, and how a task that uses them is judged. And the IT support PC, which has none of it.
const WIN = require('./sim-win.js'), W = WIN.ps;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + '\n  want: ' + want); } };
const out = (code, setup) => { const r = W.run(code, { setup: setup || '' }); if (r.sim.setupErr) return 'SETUP: ' + r.sim.setupErr; return r.outs.map(x => String(x).replace(/[ \t]+$/gm, '').replace(/\s+$/, '').replace(/^\n+/, '')).filter(Boolean).join('\n'); };
const v = (code, want, setup) => t(code.split('\n').slice(0, 9).join(' / ').slice(0, 150), out(code, setup), want);
const A = '@var $api = "https://api.town.example"', B = '@var $board = "https://board.example/api/messages"', H = '@var $head = @{ Authorization = "Bearer harbour-7431" }', F = '@files';

/* asking */
v('$w = irm "$api/weather"\n$w.high\n$w.GetType().Name', '9\nPSCustomObject', A);
v('$k = irm "$api/weather/week"\n$k.Count\n($k | Where-Object rain -lt 30).day', '5\nFriday\nSaturday', A);
v('irm "$api/weather/week" | Measure-Object | Select-Object -ExpandProperty Count', '1', A);
v('(irm "$api/weather/week") | Measure-Object | Select-Object -ExpandProperty Count', '5', A);
v('irm "$api/weather/week" | Where-Object rain -gt 50\n"end"', 'end', A);
v('irm "$api/weather/week" | Select-Object day, rain', 'day rain\n--- ----', A);
v('irm "$api/weather/week" | Select-Object -ExpandProperty day', /Property "day" cannot be found/, A);
v('(irm "$api/buses" -Body @{ stop = "Mill Lane" })[1].to\n(irm "$api/buses?stop=Mill Lane")[1].to\n(irm "$api/buses?stop=Mill%20Lane")[1].to', 'Hospital\nHospital\nHospital', A);
v('irm "$api/buses"', /Invoke-RestMethod : \{"error":"Which stop\? Add stop"\}/, A);
v('irm "$api/nothing"', /The remote server returned an error: \(404\) Not Found\./, A);
v('irm https://nosuch.example/x', /The remote name could not be resolved: 'nosuch\.example'/);
v('try { irm "$api/buses?stop=Moon" } catch { [int]$_.Exception.Response.StatusCode }', '404', A);
v('try { irm "$api/buses?stop=Moon" } catch { "$($_.Exception.Message)" }', 'The remote server returned an error: (404) Not Found.', A);
v('(iwr "$api/weather" -UseBasicParsing).StatusCode\n((iwr "$api/weather" -UseBasicParsing).Content | ConvertFrom-Json).now', '200\n7', A);
v('iwr "$api/map.pdf" -UseBasicParsing -OutFile m.pdf\n(Get-Item m.pdf).Length', '428032', A);
v('iwr "$api/weather"', /Script Execution Risk|Security Warning/, A);

/* sending */
const R = '$r = @{ place = "Mill Lane"; problem = "Light" }\n';
v(R + '(irm "$api/reports" -Method Post -Body ($r | ConvertTo-Json) -ContentType "application/json").id\n(irm "$api/reports/5012").problem', '5012\nLight', A);
v(R + 'irm "$api/reports" -Method Post -Body $r', /Send the report as JSON/, A);
v('irm "$api/reports" -Method Post -Body \'{"place":"x"}\' -ContentType "application/json"', /Invoke-RestMethod : /, A);
v('irm $board', /\(401\) Unauthorized/, B); v('(irm $board -Headers $head).Count', '2', B + '\n' + H);
v('(irm $board -Method Post -Headers $head -Body \'{"text":"Hi"}\' -ContentType "application/json").from\n(irm $board -Headers $head)[-1].text', 'Sam\nHi', B + '\n' + H);

/* trouble at their end, and time */
v('foreach ($i in 1..3) { try { (irm "$api/weather").now; break } catch { [int]$_.Exception.Response.StatusCode; Start-Sleep -Seconds 30 } }\n(Get-Date -Format HH:mm)', '503\n503\n7\n09:15', A + '\n@web busy 2');
v('try { irm "$api/weather" } catch { "down" }', 'down', A + '\n@web down');
v('irm "$api/weather" -TimeoutSec 5', /timed out/, A + '\n@web slow 30');
v('[math]::Round((Measure-Command { foreach ($r in "north", "bridge", "east") { irm "$api/traffic/$r" } }).TotalSeconds)', '12', A);
v('$a = Get-Date\nStart-Sleep 90\n((Get-Date) - $a).TotalMinutes', '1.5'); v('$d = Get-Date\n$d.Second\n$d.DayOfYear', '22\n343');

/* the registry */
const K = '@var $cv = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion"';
v('Get-ItemPropertyValue $cv\\Themes\\Personalize AppsUseLightTheme\n(Get-Item $cv\\Run).Property', '1\nOneDrive\nPhotoSync', K);
v('Set-ItemProperty $cv\\Explorer\\Advanced HideFileExt 0\n(Get-ItemProperty $cv\\Explorer\\Advanced).HideFileExt', '0', K);
v('New-Item HKCU:\\Software\\Mine | Out-Null\nSet-ItemProperty HKCU:\\Software\\Mine Days 14\n(Get-ItemProperty HKCU:\\Software\\Mine).Days + 1\nRemove-ItemProperty HKCU:\\Software\\Mine Days\n(Get-Item HKCU:\\Software\\Mine).Property.Count\nRemove-Item HKCU:\\Software\\Mine\nTest-Path HKCU:\\Software\\Mine', '15\n0\nFalse');
v('Set-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run Tea x', /Requested registry access is not allowed\./);
v('Set-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run Tea x\n(Get-Item HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run).Property', 'SecurityHealth\nTea', '@admin');
v('Get-ItemPropertyValue $cv\\Nope X', /Cannot find path '.*Nope' because it does not\s+exist/, K); v('Get-ItemPropertyValue $cv\\Run Nope', /Property Nope does not exist at path/, K);
v('Set-ItemProperty $cv\\Run Tea x -WhatIf\n(Get-Item $cv\\Run).Property.Count', /^What if: [\s\S]*\n2$/, K);

/* what Windows knows */
v('(Get-CimInstance Win32_ComputerSystem).Model\n(Get-CimInstance Win32_OperatingSystem).Caption', 'OptiPlex 7010\nMicrosoft Windows 11 Pro');
v('((Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime).Days', '14', '@up 25/11/2026 08:31:05');
const E = '@disk E: | 2 | SAM-USB | 31457280000 | 29360128000';
v('(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2").DeviceID\n(Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'").DriveType', 'E:\n3', E);
v('Get-CimInstance Win32_LogicalDisk -Filter "DriveType -eq 2"', /Get-CimInstance : Invalid query/); v('Get-CimInstance Win32_Nope', /Invalid class/);

/* other PCs */
const O = '@admin\n@fleet';
v('Invoke-Command OFFICE-PC15 { $env:COMPUTERNAME }\nicm OFFICE-PC15, RECEPTION-PC { hostname }', 'OFFICE-PC15\nOFFICE-PC15\nRECEPTION-PC', O);
v('Invoke-Command OFFICE-PC16, RECEPTION-PC { "here" }', /\[OFFICE-PC16\] Connecting to remote server OFFICE-PC16 failed[\s\S]*here$/, O);
v('Invoke-Command OFFICE-PC16 { 1 } -ErrorAction SilentlyContinue\n"end"', 'end', O);
v('$d = 14\nInvoke-Command OFFICE-PC15 { "[$d] [$using:d]" }', '[] [14]', O);
v('$s = Invoke-Command RECEPTION-PC { Get-Service Spooler }\n$s.Status\n$s.PSComputerName\n$s.Stop()', /^Running\nRECEPTION-PC\nMethod invocation failed because \[Deserialized\.System\.ServiceProcess\.ServiceController\] does not\s+contain a method named\s+'Stop'\./, O);
v('$s = New-PSSession RECEPTION-PC\nInvoke-Command -Session $s { $n = 5 }\nInvoke-Command $s { $n + 1 }\nRemove-PSSession $s\n@(Get-PSSession).Count', '6\n0', O);
v('$b = { "I am $env:COMPUTERNAME" }\nInvoke-Command RECEPTION-PC $b\n& $b', 'I am RECEPTION-PC\nI am OFFICE-PC14', O);
v('Invoke-Command RECEPTION-PC { 1 }', /Access is denied/, '@fleet');
v('Invoke-Command RECEPTION-PC -Credential (Import-Clixml it.xml) { hostname }', 'RECEPTION-PC', '@fleet\n@cred C:\\Users\\Sam\\it.xml | OFFICE\\ITAdmin | Quiet-Harbour-27');
v('Invoke-Command RECEPTION-PC -Credential (Import-Clixml it.xml) { hostname }', /user name or\s+password is incorrect/, '@fleet\n@cred C:\\Users\\Sam\\it.xml | OFFICE\\ITAdmin | wrong');

/* a script block in a variable, and a line that ends in a comma */
v('$big = { $_.Length -gt 1MB }\n@(Get-ChildItem Downloads -File | Where-Object $big).Count -gt 0', 'True', F); v('$f = { "hi $($args[0])" }\n& $f Sam', 'hi Sam');
v('$a = "x",\n  "y"\n$a.Count', '2'); t('a comma keeps the line open', W.run('$a = 1,', { live: true }).screen, />> $/);

/* jobs */
v('$j = Start-Job { "Done" }\n$j.State\n$j | Wait-Job | Out-Null\n$j.State\nReceive-Job $j\nReceive-Job $j\n"end"', 'Running\nCompleted\nDone\nend');
v('$j = Start-Job { 5 }\n$j | Wait-Job | Out-Null\nReceive-Job $j -Keep\nReceive-Job $j', '5\n5'); v('$a = Start-Job { 1 }\n$b = Start-Job { 2 }\n$a.Id\n$b.Id', '1\n3');
v('$x = 3\nStart-Job { "[$x] [$using:x]" } | Wait-Job | Receive-Job', '[] [3]'); v('(Start-Job { Get-Location } | Wait-Job | Receive-Job).Path', 'C:\\Users\\Sam\\Documents');
v('$j = Start-Job { Get-Item nothing.txt }\n$j | Wait-Job | Out-Null\n$j.State\nReceive-Job $j', /^Completed\nCannot find path 'C:\\Users\\Sam\\Documents\\nothing\.txt'[\s\S]*PSComputerName {8}: localhost$/);
v('$j = Start-Job { throw "no" }\n($j | Wait-Job).State', 'Failed');
const G = '$js = foreach ($r in "north", "bridge", "east") { Start-Job { irm "$using:api/traffic/$using:r" } }\n';
v(G + '($js | Wait-Job | Receive-Job).minutes\n$js | Remove-Job\n@(Get-Job).Count', '24\n17\n31\n0', A); v('$m = Measure-Command {\n' + G + '$js | Wait-Job\n}\n$m.TotalSeconds -lt 6', 'True', A);
v('$js = Start-Job { irm "$using:api/traffic/north" }\nReceive-Job $js\n"nothing yet"', 'nothing yet', A);

/* sign-ins */
const C = '@cred C:\\Users\\Sam\\board.xml | board | harbour-7431';
v('$c = Get-Credential board\nsecret-1\n$c.UserName\n$c.GetNetworkCredential().Password', /^\(On a real PC a box opens here[\s\S]*Password: \*{8}\nboard\nsecret-1$/);
v('$c = Import-Clixml board.xml\n"$($c.Password)"\n$c.GetNetworkCredential().Password.Length', 'System.Security.SecureString\n12', C);
v('(Get-Content board.xml | Select-String harbour | Measure-Object).Count', '0', C);
v('Import-Clixml board.xml', /Key not valid for use in specified state\./, C + ' | OFFICE-PC14\\ITAdmin'); v('Import-Clixml board.xml', /Key not valid for use in specified state\./, C + ' | OFFICE-PC15\\Sam');
v('$p = ConvertTo-SecureString "abc" -AsPlainText -Force\n$p', 'System.Security.SecureString'); v('$n = Read-Host "Name"\nJo\n"Hello $n"', 'Name: Jo\nHello Jo');

/* nobody watching */
const TX = (name, code) => '@text C:\\Users\\Sam\\' + name + ' | ' + code.replace(/\n/g, '\\n') + '\n@policy RemoteSigned';
const TK = '\nRegister-ScheduledTask T -Action (New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -File C:\\Users\\Sam\\a.ps1") -Trigger (New-ScheduledTaskTrigger -Daily -At 7am) | Out-Null';
v('.\\a.ps1\n$LASTEXITCODE\nStart-ScheduledTask T\n(Get-ScheduledTaskInfo T).LastTaskResult', 'one\n3\n3', TX('a.ps1', '"one"\nexit 3\n"two"') + TK);
v('Start-ScheduledTask T\n(Get-ScheduledTaskInfo T).LastTaskResult', '0', TX('a.ps1', 'Get-Item nothing.txt') + TK); v('Start-ScheduledTask T\n(Get-ScheduledTaskInfo T).LastTaskResult', '1', TX('a.ps1', 'throw "no"') + TK);
v('.\\a.ps1\n$LASTEXITCODE', 'last\n1', TX('a.ps1', 'try { exit 1 } finally { "last" }'));
v('Start-Transcript l.txt -Append\n"work"\nStop-Transcript\n"after"\n@(Get-Content l.txt | Select-String "^work$").Count\n@(Get-Content l.txt | Select-String "^after$").Count', /^Transcript started, output file is C:\\Users\\Sam\\l\.txt\nwork\nTranscript stopped, output file is C:\\Users\\Sam\\l\.txt\nafter\n1\n0$/);
v('Stop-Transcript', /The host is not currently transcribing/);
v('.\\a.ps1', /contains a "#requires" statement for running as\s+Administrator/, TX('a.ps1', '"hi"\n#Requires -RunAsAdministrator')); v('C:\\Users\\Sam\\a.ps1', 'hi', '@admin\n' + TX('a.ps1', '#Requires -RunAsAdministrator\n"hi"'));
v('.\\a.ps1', 'hi', TX('a.ps1', '#Requires -Version 5.1\n"hi"')); v('.\\a.ps1', /PowerShell 7/, TX('a.ps1', '#Requires -Version 7.0\n"hi"'));
v('$n = "1; 2"\niex "Write-Output $n"', '1\n2');

/* pages */
v('Get-Item todo.txt | ConvertTo-Html Name -Fragment', '<table>\n<colgroup><col/></colgroup>\n<tr><th>Name</th></tr>\n<tr><td>todo.txt</td></tr>\n</table>', F + '\n@text C:\\Users\\Sam\\todo.txt | a');
v('[PSCustomObject]@{ A = "x<y" } | ConvertTo-Html -As List -Fragment', '<table>\n<tr><td>A:</td><td>x&lt;y</td></tr>\n</table>'); v('ConvertTo-Html -Title T -Body "<p>Hi</p>"', /<title>T<\/title>\n<\/head><body>\n<p>Hi<\/p>\n<table>\n<\/table>\n<\/body><\/html>$/);

/* a drive that isn't there, and one that is */
['Get-Item D:\\x', 'Get-ChildItem D:\\', 'Copy-Item D:\\p\\* Documents', 'Copy-Item Documents\\* D:\\p', 'New-Item D:\\x -ItemType Directory', 'Set-Content D:\\x hi', 'Remove-Item D:\\x', 'Set-Location D:', '"a" | Out-File D:\\x', 'Import-Csv D:\\x.csv'].forEach(c => v(c, /Cannot find drive\. A drive with the name 'D' does not exist\./, F));
v('Test-Path D:\\x', 'False'); v('try { Copy-Item D:\\a . -ErrorAction Stop } catch { "caught" }', 'caught'); v('New-Item E:\\a.txt | Out-Null\nGet-ChildItem E:\\ -Name\nCopy-Item E:\\a.txt b.txt\nTest-Path b.txt', 'a.txt\nTrue', E);

/* judging */
const chk = (sol, code, step) => { const r = W.check(Object.assign({ t: 'code', sol, setup: '' }, step), code); return r.ok ? 'ok' : r.msg; };
const P = (text) => 'irm $board -Method Post -Headers $head -ContentType "application/json" -Body \'{"text":"' + text + '"}\' | Out-Null', BH = { setup: B + '\n' + H };
t('judged: sent', chk(P('Hi'), P('Hi'), BH), 'ok'); t('judged: not sent', chk(P('Hi'), '$board', BH), 'The message hasn’t reached the board yet.'); t('judged: twice', chk(P('Hi'), P('Hi') + '\n' + P('Hi'), BH), /was sent 2 messages, and it should have had 1/); t('judged: other words', chk(P('Hi'), P('Ho'), BH) !== 'ok', true);
t('judged: a job left', chk('Start-Job { 1 } | Wait-Job | Receive-Job\nGet-Job | Remove-Job', 'Start-Job { 1 } | Wait-Job | Receive-Job'), /`Remove-Job` clears it away/); t('judged: a session left', chk('$s = New-PSSession RECEPTION-PC\nRemove-PSSession $s', '$s = New-PSSession RECEPTION-PC', { setup: O }) !== 'ok', true);
t('judged: a sign-in', chk('Get-Credential board | Export-Clixml b.xml\nabc', 'Get-Credential board | Export-Clixml b.xml\nabd') !== 'ok', true); t('judged: the same sign-in', chk('Get-Credential board | Export-Clixml b.xml\nabc', '$c = Get-Credential board\nabc\n$c | Export-Clixml b.xml'), 'ok');
t('judged: a value', chk('Set-ItemProperty $cv\\Run A 1', 'Set-ItemProperty $cv\\Run B 1', { setup: K }) !== 'ok', true);
t('judged: with the site down', chk('try { irm "$api/weather" | Out-Null } catch { "down" }', 'try { irm "$api/weather" | Out-Null } catch { }', { setup: A, also: [['@web down\ntry { irm "$api/weather" } catch { "x" }', 'no'], ['"$api"', 'no']] }), 'ok');

/* and none of it on the IT support PC */
const it = (code) => WIN.run(code, { setup: '@ps' }).screen;
['Start-Job { 1 }', 'Invoke-RestMethod https://api.town.example', 'Start-Transcript x', 'Measure-Command { 1 }', 'Import-Clixml x', 'ConvertTo-Html'].forEach(c => t('IT support: ' + c, it(c), /Loop’s practice PC doesn’t have that command/));

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
