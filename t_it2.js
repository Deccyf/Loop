// Tests for Level 2 of the practice Windows PC (sim-win.js): Windows PowerShell 5.1 in the same window:  node t_it2.js
const W = require('./sim-win.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 600) + '\n  want: ' + want); } };
const run = (code, setup, live) => W.run(code, { setup: setup === undefined ? '@ps' : setup, live: !!live });
const out = (code, setup) => run(code, setup).screen;
const last = (code, setup) => { const r = run(code, setup); return r.outs[r.outs.length - 1]; };
const tidy = s => String(s).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, '');

// the shell: starting it, the prompt, and going back
t('powershell from cmd', out('powershell', ''), /^C:\\Users\\Sam>powershell\nWindows PowerShell\nCopyright \(C\) Microsoft Corporation\. All rights reserved\.\n\nInstall the latest PowerShell for new features and improvements! https:\/\/aka\.ms\/PSWindows\n\nPS C:\\Users\\Sam> $/);
t('PS prompt has a space after it', out('hostname'), /^PS C:\\Users\\Sam> hostname\nOFFICE-PC14\nPS C:\\Users\\Sam> $/);
t('no blank line before a PS prompt', out('hostname\nwhoami'), 'PS C:\\Users\\Sam> hostname\nOFFICE-PC14\nPS C:\\Users\\Sam> whoami\noffice-pc14\\sam\nPS C:\\Users\\Sam> ');
t('exit goes back to Command Prompt', out('powershell\nexit\nhostname', ''), /PS C:\\Users\\Sam> exit\n\nC:\\Users\\Sam>hostname\nOFFICE-PC14\n\nC:\\Users\\Sam>$/);
t('exit keeps Command Prompt’s folder', out('powershell\ncd Documents\nexit\ncd', ''), /C:\\Users\\Sam>cd\nC:\\Users\\Sam\n/);
t('cmd inside PowerShell', out('cmd\nexit'), /PS C:\\Users\\Sam> cmd\nMicrosoft Windows \[Version 10\.0\.26200\.7623\]\n\(c\) Microsoft Corporation\. All rights reserved\.\n\nC:\\Users\\Sam>exit\nPS C:\\Users\\Sam> $/);
t('exit in a PowerShell window closes it', run('exit').closed, true);
t('admin PowerShell starts in system32', out('hostname', '@ps\n@admin'), /^PS C:\\WINDOWS\\system32> hostname/);
t('pwsh is not installed', last('pwsh', ''), /'pwsh' is not recognized as an internal or external command/);
t('pwsh from PowerShell', last('pwsh'), /^pwsh : The term 'pwsh' is not recognized as the name of a cmdlet, function, script file, or operable program\. Check the\nspelling/);
t('PowerShell’s process is listed', last('Get-Process -Name powershell'), /9132   1 powershell/);
t('restart opens PowerShell again', out('Restart-Computer\nhostname', '@ps\n@admin'), /\(The PC restarts\. Once it’s back, PowerShell is opened again\.\)\nPS C:\\WINDOWS\\system32> hostname/);
t('Command Prompt’s commands that PowerShell lacks', last('ver'), /^ver : The term 'ver' is not recognized/);
t('programs work in both', tidy(last('ipconfig')), tidy(W.run('ipconfig').outs[0]));

// errors, as 5.1 shows them
t('not recognised, wrapped at 119', last('Get-Proces'), "Get-Proces : The term 'Get-Proces' is not recognized as the name of a cmdlet, function, script file, or operable\nprogram. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.\nAt line:1 char:1\n+ Get-Proces\n+ ~~~~~~~~~~\n    + CategoryInfo          : ObjectNotFound: (Get-Proces:String) [], CommandNotFoundException\n    + FullyQualifiedErrorId : CommandNotFoundException\n");
t('a blank line after an error', out('Get-Proces'), /CommandNotFoundException\n\nPS C:\\Users\\Sam> $/);
t('the ~~~ marks the command in a pipeline', last('Get-Service | Stop-Thing'), /\+ Get-Service \| Stop-Thing\n\+               ~~~~~~~~~~\n/);
t('a cmdlet’s error marks the whole command', last('Get-Service nope'), /^Get-Service : Cannot find any service with service name 'nope'\.\nAt line:1 char:1\n\+ Get-Service nope\n\+ ~{16}\n    \+ CategoryInfo          : ObjectNotFound: \(nope:String\) \[Get-Service\], ServiceCommandException\n    \+ FullyQualifiedErrorId : NoServiceFoundForGivenName,Microsoft\.PowerShell\.Commands\.GetServiceCommand/);
t('unknown parameter', last('Get-Service -Nmae x'), /A parameter cannot be found that matches parameter name 'Nmae'\.[\s\S]*NamedParameterNotFound,Microsoft\.PowerShell\.Commands\.GetServiceCommand/);
t('a shortened parameter', tidy(last('Get-Service -Na Spooler')), tidy(last('Get-Service -Name Spooler')));
t('parse error', last('Get-Service | | x'), /^At line:1 char:15\n\+ Get-Service \| \| x\n\+               ~\nAn empty pipe element is not allowed\.\n    \+ CategoryInfo          : ParserError/);
t('the next statement still runs', last('Get-Proces; hostname'), /CommandNotFoundException\n\nOFFICE-PC14$/);
t('err is the error', run('Get-Servise').err, /^Get-Servise : The term/);
t('friendly: the first line, and a tip', W.friendly(run('Get-Servise').err).detail, /^Get-Servise : The term 'Get-Servise' is not recognized/);
t('friendly tip for cmdlets', W.friendly(run('Get-Servise').err).tip, /verb, a dash and a noun/);
t('friendly tip for scripts', W.friendly(run('Set-Content a.ps1 "x"\n.\\a.ps1').err).tip, /Set-ExecutionPolicy RemoteSigned -Scope CurrentUser/);

// objects and the pipeline
t('Get-Service table', last('Get-Service Spooler'), '\nStatus   Name               DisplayName\n------   ----               -----------\nRunning  Spooler            Print Spooler\n\n');
t('two blank lines after a table', out('Get-Service Spooler'), /Print Spooler\n\n\nPS C:\\Users\\Sam> $/);
t('display names cut at 38', last('Get-Service WinRM'), /Running  WinRM|Stopped  WinRM              Windows Remote Management \(WS-Manag\.\.\./);
t('services sorted by name', tidy(last('Get-Service | Select-Object -ExpandProperty Name')).split('\n').join(','), 'Audiosrv,BITS,Dhcp,Dnscache,Fax,RemoteRegistry,Spooler,TermService,W32Time,WinDefend,WinRM,WSearch,wuauserv');
t('stopped services are stopped in cmd too', W.run('sc query fax').outs[0], /STATE {14}: 1  STOPPED/);
t('Format-List view', tidy(last('Get-Service Spooler | Format-List')), 'Name                : Spooler\nDisplayName         : Print Spooler\nStatus              : Running\nDependentServices   : {Fax}\nServicesDependedOn  : {RPCSS, http}\nCanPauseAndContinue : False\nCanShutdown         : True\nCanStop             : True\nServiceType         : Win32OwnProcess, InteractiveProcess');
t('Format-List *', last('Get-Service Spooler | Format-List *'), /StartType {11}: Automatic/);
t('Select-Object: a table sized to fit, enums on the right', tidy(last('Get-Service | Select-Object Name, Status -First 2')), 'Name      Status\n----      ------\nAudiosrv Running\nBITS     Stopped');
t('five properties make a list', last('Get-Service Spooler | Select-Object Name, Status, StartType, CanStop, DisplayName'), /^\n\nName {8}: Spooler\nStatus {6}: Running/);
t('Where-Object, simple', tidy(last('Get-Service | Where-Object Status -eq Stopped | Select-Object -ExpandProperty Name')).split('\n').length, 6);
t('Where-Object, braces and -and', tidy(last('Get-Service | Where-Object { $_.Status -eq "Running" -and $_.DisplayName -like "*Windows*" } | Select-Object -ExpandProperty Name')), 'Audiosrv\nWSearch\nwuauserv');
t('Where-Object -ne', tidy(last('Get-Service | Where-Object Status -ne Running | Measure-Object | Select-Object -ExpandProperty Count')), '6');
t('Where-Object $false', last('Get-Process | Where-Object Responding -eq $false', '@ps\n@proc EXCEL.EXE 8840 1912344 hung'), /8840   1 EXCEL\n/);
t('Sort-Object by an enum’s number', tidy(last('Get-Service | Sort-Object Status | Select-Object -First 1 -ExpandProperty Status')), 'Stopped');
t('Sort-Object -Descending', last('Get-Process | Sort-Object WS -Descending | Select-Object -First 1'), /8216   1 OUTLOOK\n\n$/);
t('Format-Table chosen columns', tidy(last('Get-Service Spooler, Fax | Format-Table Name, StartType')), 'Name    StartType\n----    ---------\nSpooler Automatic\nFax        Manual');
t('Format-Table -AutoSize on a view', tidy(last('Get-Service WinRM | Format-Table -AutoSize')), 'Status  Name  DisplayName\n------  ----  -----------\nStopped WinRM Windows Remote Management (WS-Management)');
t('nothing to sort after Format-Table', last('Get-Service | Format-Table Name | Sort-Object Name'), /Name\n----/);
t('Measure-Object', tidy(last('Get-Service | Measure-Object')), 'Count    : 13\nAverage  :\nSum      :\nMaximum  :\nMinimum  :\nProperty :');
t('ForEach-Object', tidy(last('Get-Service Spooler, Fax | ForEach-Object { $_.Name.ToUpper() }')), 'SPOOLER\nFAX');
t('calculated property', tidy(last('Get-Volume -DriveLetter C | Select-Object DriveLetter, @{Name="Free (GB)"; Expression={[math]::Round($_.SizeRemaining / 1GB, 1)}}')), 'DriveLetter Free (GB)\n----------- ---------\nC                44.9');
t('Get-Command -Noun', tidy(last('Get-Command -Noun Service')).split('\n')[2], 'Cmdlet          Get-Service                                        3.1.0.0    Microsoft.PowerShell.Management');
t('Get-Command for an alias', tidy(last('Get-Command dir')).split('\n')[2], 'Alias           dir -> Get-ChildItem                               3.1.0.0    Microsoft.PowerShell.Management');
t('Get-Help', last('Get-Help Get-Service'), /^\nNAME\n    Get-Service\n\nSYNOPSIS\n    Gets the services on a local or remote computer\.\n/);

// values, variables and the language
t('a variable', tidy(last('$x = 3 * 4\n$x')), '12');
t('a list', tidy(last('$hosts = "a", "b", "c"\n$hosts.Count')), '3');
t('double quotes fill in variables', tidy(last('$h = "files"\n"$h is up"')), 'files is up');
t('single quotes don’t', tidy(last('$h = "files"\n\'$h is up\'')), '$h is up');
t('$env', tidy(last('Write-Host "Hello, $env:COMPUTERNAME"')), 'Hello, OFFICE-PC14');
t('1GB', tidy(last('1GB')), '1073741824');
t('a double, to 15 figures', tidy(last('48213512192 / 1GB')), '44.9023323059082');
t('[math]::Round', tidy(last('[math]::Round(44.9023, 1)')), '44.9');
t('member of a command’s result', tidy(last('(Get-Service Spooler).DisplayName')), 'Print Spooler');
t('member of many', tidy(last('(Get-Service Spooler, Fax).Name')), 'Spooler\nFax');
t('foreach', tidy(last('foreach ($i in 1, 2) { Write-Host "n$i" }')), 'n1\nn2');
t('if and else', tidy(last('if (1 -gt 2) { "yes" } else { "no" }')), 'no');
t('elseif', tidy(last('$n = 5\nif ($n -lt 3) { "small" } elseif ($n -lt 9) { "middle" } else { "big" }')), 'middle');
t('-like and -match ignore case', tidy(last('"Spooler" -like "spool*"; "Spooler" -match "^SP"')), 'True\nTrue');
t('-not', tidy(last('-not (1 -eq 2)')), 'True');
t('a DateTime alone', last('(Get-CimInstance Win32_OperatingSystem).LastBootUpTime', '@ps\n@boot 18/11/2026 08:57:30'), '\n18 November 2026 08:57:30\n\n');
t('Write-Host', tidy(last('Write-Host "a" "b"')), 'a b');
t('Clear-Host', out('hostname\ncls\nwhoami'), /^PS C:\\Users\\Sam> whoami\n/);

// typing a command over several lines: >>
const open = run('foreach ($h in "a", "b") {\nWrite-Host $h', '@ps', true);
t('an open brace carries on at >>', open.screen, 'PS C:\\Users\\Sam> foreach ($h in "a", "b") {\n>> Write-Host $h\n>> ');
t('and says how many lines so far', open.more, 2);
t('nothing has run yet', open.err, null);
t('the closing brace runs it', out('foreach ($h in "a", "b") {\nWrite-Host $h\n}'), 'PS C:\\Users\\Sam> foreach ($h in "a", "b") {\n>> Write-Host $h\n>> }\na\nb\nPS C:\\Users\\Sam> ');
t('an empty line inside is kept', run('foreach ($h in "a") {\n\nWrite-Host $h\n}', '@ps', true).screen, /\n>> \n>> Write-Host \$h\n>> }\na\nPS C:\\Users\\Sam> $/);
t('a pipe at the end carries on', run('Get-Service Spooler |', '@ps', true).more, 1);
t('an open quote carries on', run('Write-Host "a', '@ps', true).more, 1);
t('a here-string', tidy(last('Set-Content x.txt @\'\nline one\nline two\n\'@\nGet-Content x.txt')), 'line one\nline two');
t('a here-string waits for \'@', run('Set-Content x.txt @\'\nline one', '@ps', true).screen, /\n>> line one\n>> $/);
t('a closed statement runs at once', run('if ($true) { "yes" }', '@ps', true).screen, /\nyes\nPS C:\\Users\\Sam> $/);

// the PC
t('Get-Process view', last('Get-Process -Name EXCEL', '@ps\n@proc EXCEL.EXE 8840 1912344 hung'), /^\nHandles  NPM\(K\)    PM\(K\)      WS\(K\)     CPU\(s\)     Id  SI ProcessName\n-------  ------    -----      -----     ------     --  -- -----------\n {4}\d+ +\d+ +\d+    1912344     412\.53   8840   1 EXCEL\n\n$/);
t('Get-Process -Name with .exe', last('Get-Process -Name EXCEL.EXE', '@ps\n@proc EXCEL.EXE 8840 1912344 hung'), /Cannot find a process with the name "EXCEL\.EXE"\. Verify the process name and call the cmdlet again\./);
t('Stop-Process ends a hung program at once', tidy(last('Stop-Process -Name EXCEL\nGet-Process | Where-Object Responding -eq $false', '@ps\n@proc EXCEL.EXE 8840 1912344 hung')), '');
t('Stop-Process with a name and no -Name', last('Stop-Process EXCEL'), /Cannot bind parameter 'Id'\. Cannot convert value "EXCEL" to type "System\.Int32"\. Error: "Input string\nwas not in a correct format\."/);
t('Stop-Process -Id', W.shape(run('Stop-Process -Id 8840', '@ps\n@proc EXCEL.EXE 8840 1912344 hung').sim).procs.some(p => p.pid === 8840), false);
t('Windows’ own processes refuse', last('Stop-Process -Id 628', '@ps\n@admin'), /Cannot stop process "csrss \(628\)" because of the following error: Access is denied/);
t('a service’s process asks an administrator first', run('Stop-Process -Name spoolsv', '@ps\n@admin', true).screen, /Performing the operation "Stop-Process" on target "spoolsv \(2944\)"\.\n\[Y\] Yes  \[A\] Yes to All  \[N\] No  \[L\] No to All  \[S\] Suspend  \[\?\] Help \(default is "Y"\): $/);
t('and Enter takes the default', W.shape(run('Stop-Process -Name spoolsv\n\n', '@ps\n@admin').sim).svc.spooler, false);
t('services need an administrator', last('Restart-Service Spooler'), /^Restart-Service : Service 'Print Spooler \(Spooler\)' cannot be stopped due to the following error: Cannot open Spooler\nservice on computer '\.'\./);
t('Restart-Service gives the spooler a new process', last('Restart-Service Spooler\nGet-Process -Name spoolsv', '@ps\n@admin'), /10412   0 spoolsv/);
t('Stop-Service and Start-Service', JSON.stringify([W.shape(run('Stop-Service Spooler', '@ps\n@admin').sim).svc.spooler, W.shape(run('Start-Service Fax', '@ps\n@admin').sim).svc.fax]), '[false,true]');
t('DNS Client won’t stop', last('Stop-Service Dnscache', '@ps\n@admin'), /Cannot stop Dnscache\nservice on computer '\.'\./);
t('Get-ComputerInfo -Property', tidy(last('Get-ComputerInfo -Property CsName, OsName')), 'CsName      OsName\n------      ------\nOFFICE-PC14 Microsoft Windows 11 Pro');
t('wildcards make a list', last('Get-ComputerInfo -Property Os*'), /^\n\nOsName {15}: Microsoft Windows 11 Pro\n/);
t('Win32_OperatingSystem', tidy(last('Get-CimInstance Win32_OperatingSystem')), 'SystemDirectory     Organization BuildNumber RegisteredUser SerialNumber            Version\n---------------     ------------ ----------- -------------- ------------            -------\nC:\\WINDOWS\\system32              26200       Sam            00330-80000-00000-AA412 10.0.26200');
t('LastBootUpTime', tidy(last('Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime', '@ps\n@boot 18/11/2026 08:57:30')), 'LastBootUpTime\n--------------\n18/11/2026 08:57:30');
t('a restart sets it afresh', tidy(last('Restart-Computer\nGet-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime', '@ps\n@boot 18/11/2026 08:57:30')), 'LastBootUpTime\n--------------\n09/12/2026 09:16:02');
t('Get-Volume', tidy(last('Get-Volume -DriveLetter C')).split('\n')[2], 'C           Windows      NTFS           Fixed     Healthy      OK                      44.9 GB    476 GB');
t('Get-Volume another letter', last('Get-Volume -DriveLetter D'), /No MSFT_Volume objects found with property 'DriveLetter' equal to 'D'\./);
t('space follows the disk', tidy(last('[math]::Round((Get-Volume -DriveLetter C).SizeRemaining / 1GB, 1)', '@ps\n@free 3328599654')), '3.1');

// the network
t('Get-NetIPConfiguration', tidy(last('Get-NetIPConfiguration')), 'InterfaceAlias       : Ethernet\nInterfaceIndex       : 12\nInterfaceDescription : Intel(R) Ethernet Connection (17) I219-LM\nNetProfile.Name      : office.example\nIPv4Address          : 192.168.1.23\nIPv6DefaultGateway   :\nIPv4DefaultGateway   : 192.168.1.1\nDNSServer            : 192.168.1.1');
t('unplugged', tidy(last('Get-NetIPConfiguration', '@ps\n@unplug')), /\nNetAdapter\.Status    : Disconnected$/);
t('169.254', last('Get-NetIPConfiguration', '@ps\n@apipa'), /IPv4Address          : 169\.254\.38\.112\n[\s\S]*IPv4DefaultGateway   :\nDNSServer            : fec0:0:0:ffff::1\n {23}fec0:0:0:ffff::2/);
t('disabled: no IP configuration', tidy(last('Get-NetIPConfiguration', '@ps\n@nic off')), '');
t('disabled: not in ipconfig', tidy(W.run('ipconfig', { setup: '@nic off' }).outs[0]), 'Windows IP Configuration');
t('disabled: Get-NetAdapter says so', tidy(last('Get-NetAdapter', '@ps\n@nic off')).split('\n')[2], 'Ethernet                  Intel(R) Ethernet Connection (17) I2...      12 Disabled     B0-4F-13-6A-2C-81             0 bps');
t('disabled: pings fail', W.run('ping -n 1 192.168.1.1', { setup: '@nic off' }).outs[0], /General failure/);
t('Enable-NetAdapter needs an administrator', last('Enable-NetAdapter -Name Ethernet', '@ps\n@nic off'), /^Enable-NetAdapter : Access denied/);
t('Enable-NetAdapter', tidy(last('Enable-NetAdapter -Name Ethernet\nGet-NetIPConfiguration', '@ps\n@admin\n@nic off')), /IPv4Address          : 192\.168\.1\.23/);
t('Disable-NetAdapter asks first', run('Disable-NetAdapter -Name Ethernet', '@ps\n@admin', true).screen, /Disable-NetAdapter 'Ethernet'\n\[Y\] Yes/);
t('Test-Connection', tidy(last('Test-Connection 192.168.1.1 -Count 1')), 'Source        Destination     IPV4Address      IPV6Address                              Bytes    Time(ms)\n------        -----------     -----------      -----------                              -----    --------\nOFFICE-PC14   192.168.1.1     192.168.1.1                                               32       0');
t('Test-Connection -Count', tidy(last('Test-Connection 1.1.1.1 -Count 3')).split('\n').length, 5);
t('Test-Connection -Quiet', tidy(last('Test-Connection 1.1.1.1 -Quiet; Test-Connection 192.168.1.99 -Quiet')), 'True\nFalse');
t('a timeout, as 5.1 words it', last('Test-Connection 1.1.1.1', '@ps\n@internet down'), /^Test-Connection : Testing connection to computer '1\.1\.1\.1' failed: Error due to lack of resources\n[\s\S]*ResourceUnavailable: \(1\.1\.1\.1:String\) \[Test-Connection\], PingException\n[\s\S]*TestConnectionException,Microsoft\.PowerShell\.Commands\.TestConnectionCommand/);
t('an unknown name', last('Test-Connection nosuch.example'), /failed: No such host is known/);
t('Test-NetConnection', tidy(last('Test-NetConnection files')), 'ComputerName           : files\nRemoteAddress          : 192.168.1.10\nInterfaceAlias         : Ethernet\nSourceAddress          : 192.168.1.23\nPingSucceeded          : True\nPingReplyDetails (RTT) : 0 ms');
t('Test-NetConnection -Port, open', tidy(last('Test-NetConnection files -Port 445')), 'ComputerName     : files\nRemoteAddress    : 192.168.1.10\nRemotePort       : 445\nInterfaceAlias   : Ethernet\nSourceAddress    : 192.168.1.23\nTcpTestSucceeded : True');
t('Test-NetConnection -Port, closed', tidy(last('Test-NetConnection files -Port 3389')), /^WARNING: TCP connect to \(192\.168\.1\.10 : 3389\) failed\n\nComputerName {11}: files[\s\S]*PingSucceeded          : True\nPingReplyDetails \(RTT\) : 0 ms\nTcpTestSucceeded       : False$/);
t('Test-NetConnection with no name', last('Test-NetConnection'), /ComputerName           : internetbeacon\.msedge\.net\nRemoteAddress          : 13\.107\.4\.52/);
t('Resolve-DnsName', tidy(last('Resolve-DnsName www.loop.example')), 'Name                                           Type   TTL   Section    IPAddress\n----                                           ----   ---   -------    ---------\nwww.loop.example                               A      300   Answer     203.0.113.80');
t('Resolve-DnsName adds the suffix', tidy(last('Resolve-DnsName files')).split('\n')[2], 'files.office.example                           A      600   Answer     192.168.1.10');
t('Resolve-DnsName -Server', tidy(last('Resolve-DnsName www.loop.example -Server 1.1.1.1', '@ps\n@dns down')).split('\n')[2], /^www\.loop\.example/);
t('Resolve-DnsName, server down', last('Resolve-DnsName www.loop.example', '@ps\n@dns down'), /^Resolve-DnsName : www\.loop\.example : This operation returned because the timeout period expired/);
t('Resolve-DnsName, no such name', last('Resolve-DnsName nosuch.example'), /nosuch\.example : DNS name does not exist[\s\S]*DNS_ERROR_RCODE_NAME_ERROR,Microsoft\.DnsClient\.Commands\.ResolveDnsName/);
t('Clear-DnsClientCache', W.shape(run('Clear-DnsClientCache', '@ps\n@stale files 192.168.1.9').sim).stale.length, 0);

// shares, drives and printers
t('a share by its UNC path', last('Get-ChildItem \\\\files\\Shared'), /^\n    Directory: \\\\files\\Shared\n\n\nMode {16}LastWriteTime {9}Length Name\n----/);
t('folders first, then files', tidy(last('Get-ChildItem \\\\files\\Shared')).split('\n').slice(5, 7).join('|'), /Forms\|.*Holiday rota\.xlsx$/);
t('net use, none', W.run('net use').outs[0], 'New connections will be remembered.\n\nThere are no entries in the list.');
t('net use maps', W.run('net use S: \\\\files\\Shared\nnet use').outs[1], 'New connections will be remembered.\n\n\nStatus       Local     Remote                    Network\n\n' + '-'.repeat(79) + '\nOK           S:        \\\\files\\Shared            Microsoft Windows Network\nThe command completed successfully.');
t('net use, no such share', W.run('net use T: \\\\files\\Sahred').outs[0], 'System error 67 has occurred.\n\nThe network name cannot be found.');
t('net use, not allowed', W.run('net use T: \\\\files\\Accounts').outs[0], 'System error 5 has occurred.\n\nAccess is denied.');
t('net use, server off', W.run('net use T: \\\\files\\Shared', { setup: '@host files down' }).outs[0], 'System error 53 has occurred.\n\nThe network path was not found.');
t('net use, letter taken', W.run('net use S: \\\\files\\Scans', { setup: '@map S \\\\files\\Shared' }).outs[0], 'System error 85 has occurred.\n\nThe local device name is already in use.');
t('net use *', W.run('net use * \\\\files\\Scans').outs[0], 'Drive Z: is now connected to \\\\files\\Scans.\n\nThe command completed successfully.');
t('net use /delete', W.run('net use S: /delete', { setup: '@map S \\\\files\\Shared' }).outs[0], 'S: was deleted successfully.');
t('a mapped drive in Command Prompt', W.run('dir /b S:\\', { setup: '@map S \\\\files\\Shared' }).outs[0], 'Forms\nHoliday rota.xlsx\nPrice list.xlsx\nRead me.txt');
t('its volume', W.run('dir S:\\', { setup: '@map S \\\\files\\Shared' }).outs[0], /^ Volume in drive S is Data\n Volume Serial Number is 3C7E-A015\n\n Directory of S:\\/);
t('S: on its own', W.run('S:\ncd', { setup: '@map S \\\\files\\Shared' }).screen, /S:\\>cd\nS:\\/);
t('Command Prompt can’t cd to a UNC path', W.run('cd \\\\files\\Shared').outs[0], 'CMD does not support UNC paths as current directories.');
t('PowerShell can', out('cd \\\\files\\Shared'), /PS Microsoft\.PowerShell\.Core\\FileSystem::\\\\files\\Shared> $/);
t('New-PSDrive -Persist', tidy(last('New-PSDrive -Name S -PSProvider FileSystem -Root \\\\files\\Shared -Persist')), 'Name           Used (GB)     Free (GB) Provider      Root\n----           ---------     --------- --------      ----\nS                 812.80       1050.22 FileSystem    \\\\files\\Shared');
t('Get-SmbMapping', tidy(last('net use S: \\\\files\\Shared\nGet-SmbMapping')), 'Status Local Path Remote Path\n------ ---------- -----------\nOK     S:         \\\\files\\Shared');
t('a drive that exists', last('New-PSDrive -Name S -PSProvider FileSystem -Root \\\\files\\Scans -Persist', '@ps\n@map S \\\\files\\Shared'), /A drive with the name 'S' already exists\./);
t('Get-PSDrive', tidy(last('Get-PSDrive -PSProvider FileSystem')), 'Name           Used (GB)     Free (GB) Provider      Root\n----           ---------     --------- --------      ----\nC                 431.10         44.90 FileSystem    C:\\');
t('a drive for this session only', tidy(last('New-PSDrive -Name Shared -PSProvider FileSystem -Root \\\\files\\Shared\nTest-Path Shared:\\Forms')), /True$/);
t('Remove-PSDrive', JSON.stringify(W.shape(run('Remove-PSDrive S', '@ps\n@map S \\\\files\\Shared').sim).maps), '{}');
t('Get-Printer', tidy(last('Get-Printer | Format-Table Name, PrinterStatus, JobCount', '@ps\n@print stuck')), 'Name                   PrinterStatus JobCount\n----                   ------------- --------\nOffice printer         Error                2\nMicrosoft Print to PDF Normal               0');
t('Get-PrintJob', tidy(last('Get-PrintJob -PrinterName "Office printer" | Format-Table Id, DocumentName, JobStatus', '@ps\n@print stuck')), 'Id DocumentName         JobStatus\n-- ------------         ---------\n 2 Quarterly report.pdf Error, Printing\n 3 Team rota.xlsx       Normal');
t('Remove-PrintJob', JSON.stringify((s => [s.queue, s.stuck])(W.shape(run('Remove-PrintJob -PrinterName "Office printer" -ID 2', '@ps\n@print stuck').sim))), '[2,false]');
t('Remove-PrintJob from the pipe', W.shape(run('Get-PrintJob -PrinterName "Office printer" | Remove-PrintJob', '@ps\n@print stuck').sim).queue, 0);
t('the spooler stopped', last('Get-PrintJob -PrinterName "Office printer"', '@ps\nnet stop spooler'), /The spooler service is not reachable\.  Ensure the spooler service is running\./);

// scripts and the execution policy
t('Restricted to begin with', tidy(last('Get-ExecutionPolicy')), 'Restricted');
t('-List', tidy(last('Get-ExecutionPolicy -List')), '        Scope ExecutionPolicy\n        ----- ---------------\nMachinePolicy       Undefined\n   UserPolicy       Undefined\n      Process       Undefined\n  CurrentUser       Undefined\n LocalMachine       Undefined');
t('a script won’t run', last('Set-Content a.ps1 "Write-Host hi"\n.\\a.ps1'), /^\.\\a\.ps1 : File C:\\Users\\Sam\\a\.ps1 cannot be loaded because running scripts is disabled on this system\. For more\ninformation, see about_Execution_Policies at https:\/go\.microsoft\.com\/fwlink\/\?LinkID=135170\.\n[\s\S]*SecurityError: \(:\) \[\], PSSecurityException\n    \+ FullyQualifiedErrorId : UnauthorizedAccess/);
t('without .\\ it isn’t found, with a suggestion', last('Set-Content a.ps1 "Write-Host hi"\na.ps1'), /CommandNotFoundException\n\n\nSuggestion \[3,General\]: The command a\.ps1 was not found, but does exist in the current location\. Windows PowerShell does not load commands from the current location by default\. If you trust this command, instead type: "\.\\a\.ps1"\./);
const ask = run('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', '@ps', true);
t('Set-ExecutionPolicy asks', ask.screen, /\nExecution Policy Change\nThe execution policy helps protect you from scripts that you do not trust\. Changing the execution policy might expose\nyou to the security risks described in the about_Execution_Policies help topic at\nhttps:\/go\.microsoft\.com\/fwlink\/\?LinkID=135170\. Do you want to change the execution policy\?\n\[Y\] Yes  \[A\] Yes to All  \[N\] No  \[L\] No to All  \[S\] Suspend  \[\?\] Help \(default is "N"\): $/);
t('a question that Enter answers', JSON.stringify([ask.ask, ask.blank]), '[true,true]');
t('Enter alone is No', W.shape(run('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\n\nhostname').sim).policy, 'Undefined Undefined');
t('Y changes it', W.shape(run('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY').sim).policy, 'RemoteSigned Undefined');
t('another answer asks again', out('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\nmaybe\ny'), /\(default is "N"\): maybe\n\[Y\] Yes  \[A\] Yes to All  \[N\] No  \[L\] No to All  \[S\] Suspend  \[\?\] Help \(default is "N"\): y\nPS C:\\Users\\Sam> $/);
t('LocalMachine needs an administrator', last('Set-ExecutionPolicy RemoteSigned -Force'), /Access to the registry key\n'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft\.PowerShell' is denied\./);
t('a policy name it doesn’t know', last('Set-ExecutionPolicy Open -Scope CurrentUser'), /Unable to match the identifier name Open to a valid enumerator name\.\nSpecify one of the following enumerator names and try again:\nUnrestricted, RemoteSigned, AllSigned, Restricted, Default, Bypass, Undefined/);
t('then the script runs', tidy(last('Set-Content a.ps1 "Write-Host hi"\n.\\a.ps1', '@ps\n@policy RemoteSigned')), 'hi');
t('a script with a loop', tidy(last('Set-Content a.ps1 @\'\n$n = "x", "y"\nforeach ($i in $n) {\nWrite-Host "got $i"\n}\n\'@\n.\\a.ps1', '@ps\n@policy RemoteSigned')), 'got x\ngot y');
t('a script’s own variables stay in it', tidy(last('Set-Content a.ps1 "$inside = 5"\n.\\a.ps1\n"[$inside]"', '@ps\n@policy RemoteSigned')), '[]');
t('an error in a script says where', last('Set-Content a.ps1 @\'\nWrite-Host ok\nGet-Servise\n\'@\n.\\a.ps1', '@ps\n@policy RemoteSigned'), /At C:\\Users\\Sam\\a\.ps1:2 char:1\n\+ Get-Servise/);
t('> writes what would be shown', tidy(last('Get-Service Spooler > s.txt\nGet-Content s.txt')), 'Status   Name               DisplayName\n------   ----               -----------\nRunning  Spooler            Print Spooler');
t('>> adds to it', tidy(last('"one" > s.txt\n"two" >> s.txt\nGet-Content s.txt')), 'one\ntwo');
t('Out-File', tidy(last('Get-Service Spooler | Out-File s.txt\nGet-Content s.txt')).split('\n')[2], 'Running  Spooler            Print Spooler');
t('Add-Content', tidy(last('Set-Content n.txt "a"\nAdd-Content n.txt "b"\nGet-Content n.txt')), 'a\nb');
t('Get-ChildItem', last('Get-ChildItem'), /d-r--- {7}02\/09\/2026     10:14 {16}Desktop/);
t('Set-Location to nowhere', last('cd Nope'), /^Set-Location : Cannot find path 'C:\\Users\\Sam\\Nope' because it does not exist\./);

// judging
const step = o => Object.assign({ t: 'code', starter: '' }, o);
t('judge: in the wrong shell', W.check(step({ sol: 'powershell\nGet-Service Spooler', show: true }), 'sc query spooler').msg, /this is a job for PowerShell: `powershell` starts it/);
t('judge: still in PowerShell', W.check(step({ sol: 'hostname' }), 'powershell\nhostname').msg, /still in PowerShell at the end\. `exit` goes back/);
t('judge: adapter', W.check(step({ sol: 'Enable-NetAdapter -Name Ethernet', setup: '@ps\n@admin\n@nic off' }), 'Get-NetAdapter').msg, /still disabled\. `Enable-NetAdapter -Name Ethernet`/);
t('judge: a drive to map', W.check(step({ sol: 'net use S: \\\\files\\Shared', setup: '@ps' }), 'net use T: \\\\files\\Shared').msg, /There should be a drive S: mapped to \\\\files\\shared/);
t('judge: a drive either way', W.check(step({ sol: 'net use S: \\\\files\\Shared', setup: '@ps' }), 'New-PSDrive -Name S -PSProvider FileSystem -Root \\\\files\\Shared -Persist').ok, true);
t('judge: the policy', W.check(step({ sol: 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY', setup: '@ps' }), 'Get-ExecutionPolicy').msg, /should be RemoteSigned: `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`/);
t('judge: Write-Host isn’t showing', W.check(step({ sol: 'Get-Service Spooler | Select-Object -ExpandProperty DisplayName', setup: '@ps', show: true }), 'Write-Host "Print Spooler"').ok, false);
t('judge: comments are ignored', W.check(step({ sol: 'hostname', setup: '@ps', must: [[/Get-Service/, 'Use Get-Service.']] }), '# Get-Service\nhostname').msg, 'Use Get-Service.');
t('help sheet', W.help('Get-Service | Where-Object Status -eq Stopped', '@ps').map(x => x.split(':')[0]).join(', '), 'Get-Service, Where-Object');

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
