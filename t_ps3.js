// The PowerShell course's Level 3 on its practice PC:  node t_ps3.js
// Rules on a function's settings, its messages and help, functions in a pipeline, -WhatIf and -Confirm, dates, scheduled tasks that
// really run their script, and modules: where they're found, what they show, manifests and the Gallery. And the IT support PC, which has none of it.
const WIN = require('./sim-win.js'), W = WIN.ps;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + '\n  want: ' + want); } };
const out = (code, setup) => { const r = W.run(code, { setup: setup || '' }); return r.outs.map(x => String(x).replace(/[ \t]+$/gm, '').replace(/\s+$/, '').replace(/^\n+/, '')).filter(Boolean).join('\n'); };
const v = (code, want, setup) => t(code.split('\n').slice(0, 9).join(' / ').slice(0, 150), out(code, setup), want);
const F = '@files';

/* rules on settings */
const M = 'function f { param([Parameter(Mandatory)]$A, $B = 2) "$A-$B" }\n';
v(M + 'f\n7', /cmdlet f at command pipeline position 1\nSupply values for the following parameters:\nA: 7\n7-2/);
v(M + 'f 1\nf -B 5 -A 3', '1-2\n3-5');
v(M + 'f ""', /Cannot bind argument to parameter 'A' because it is an empty string/);
v('function f { param([Parameter(Mandatory = $true)]$A) $A }\nf 4', '4');
v('function f { param([Parameter(Mandatory=$false)]$A) "[$A]" }\nf', '[]');
const S = 'function f { param([ValidateSet("Light", "Dark")]$T = "Light") $T }\n';
v(S + 'f\nf dark', 'Light\ndark');
v(S + 'f Drak', /^f : Cannot validate argument on parameter 'T'\. The argument "Drak" does not belong to the set "Light,Dark"/);
v('function f { param([ValidateSet("Light, Dark")]$T) $T }\nf Dark', /does not belong to the set "Light, Dark"/);
v('function f { param([ValidateSet(\'A\',\'B\')]$T) $T }\nf b', 'b');
v('function f { param([ValidateRange(1, 20)]$N) $N }\nf 20\nf 21', /^20\nf : Cannot validate argument on parameter 'N'\. The 21 argument is greater than the maximum allowed range of 20/);
v('function f { param([switch]$S) if ($S) { "on" } else { "off" } }\nf\nf -S\nf -S:$false\n$x = $true\nf -S:$x', 'off\non\noff\non');
v('function f { [CmdletBinding()] param($A) $A }\nf 1 2', /A positional parameter cannot be found that accepts argument '2'/);
v('function f { [CmdletBinding()] param($A) $A }\nf -Nope 2', /A parameter cannot be found that matches parameter name 'Nope'/);
v('function f { param([Alias("Folder")]$Path) $Path }\nf -Folder x', 'x');

/* messages, and where they go */
const V = 'function f { [CmdletBinding()] param() Write-Verbose "look"; Write-Error "bad"; Write-Warning "care"; Write-Host "hi"; "out" }\n';
v('function f { [CmdletBinding()] param() Write-Verbose "look"; 5 }\nf\nf -Verbose\n(f -Verbose) + 1', '5\nVERBOSE: look\n5\nVERBOSE: look\n6');
v('Write-Verbose "quiet"\nWrite-Verbose "loud" -Verbose', 'VERBOSE: loud');
v('$VerbosePreference = "Continue"\nWrite-Verbose "now"', 'VERBOSE: now');
v(V + 'f 2>$null', 'WARNING: care\nhi\nout'); v(V + 'f 3>$null 2>$null', 'hi\nout'); v(V + 'f *>$null\n"end"', 'end'); v(V + 'f 2>$null 3>$null 6>$null | ForEach-Object { "[$_]" }', '[out]');
v(V + 'f 2>$null -Verbose 3>$null', 'VERBOSE: look\nhi\nout');
v(V + 'f 2>e.txt 3>$null 6>$null\n(Get-Content e.txt)[0]', 'out\nf : bad');
v(V + 'f -ErrorAction SilentlyContinue 3>$null', 'hi\nout'); v(V + 'try { f -ErrorAction Stop 3>$null } catch { "caught $($_.Exception.Message)" }', 'caught bad');
v('Get-Item nope.txt 2>$null\n$Error[0].Exception.Message', /^Cannot find path '.*nope\.txt' because it does not exist\.$/);
v('nosuch 2>$null', /'nosuch' is not recognized/);
v('Write-Output 2 > two.txt\nGet-Content two.txt', '2');
v('function f { [CmdletBinding()] param($P) Write-Error "No $P"; return; "never" }\nf x 2>$null\n"done"', 'done');

/* help of its own */
const H = 'function Get-Share {\n<#\n.SYNOPSIS\nShares a bill.\n.PARAMETER People\nHow many pay.\n.EXAMPLE\nGet-Share 60 4\n#>\n  param($Total, $People = 2)\n  $Total / $People\n}\n';
v(H + '(Get-Help Get-Share).Synopsis', 'Shares a bill.');
v(H + 'Get-Help Get-Share', /NAME\n {4}Get-Share[\s\S]*SYNOPSIS\n {4}Shares a bill\.[\s\S]*Get-Share \[\[-Total\] <Object>\] \[\[-People\] <Object>\]/);
v(H + 'Get-Help Get-Share -Parameter People', /-People <Object>\n {4}How many pay\./);
v(H + 'Get-Help Get-Share -Examples', /EXAMPLE 1 -+\n\n {4}PS C:\\>Get-Share 60 4/);
v(H + 'Get-Share 60 4', '15');
v('. .\\h.ps1\n(Get-Help f).Synopsis', 'Above it.', '@text h.ps1 | <#\\n.SYNOPSIS\\nAbove it.\\n#>\\nfunction f { 1 }\n@policy RemoteSigned');
v('. .\\h.ps1\n(Get-Help f).Synopsis', 'In lines.', '@text h.ps1 | # .SYNOPSIS\\n# In lines.\\nfunction f { 1 }\n@policy RemoteSigned');

/* in a pipeline */
const P = 'function f { param([Parameter(ValueFromPipeline)]$X) ';
v(P + 'process { "[$X]" } }\n1, 2, 3 | f\nf 9', '[1]\n[2]\n[3]\n[9]');
v(P + '"[$X]" }\n1, 2, 3 | f', '[3]');
v(P + 'begin { $s = 0; "go" } process { $s += $X } end { "sum $s" } }\n1, 2, 3 | f', 'go\nsum 6');
v(P + 'begin { "b" } process { $X; Get-Item nope } end { "e" } }\n1, 2 | f 2>$null', 'b\n1\n2\ne');
v('function f { process { $_ * 2 } }\n1, 2 | f', '2\n4');
v('function f { [CmdletBinding()] param($X) "x" }\n1 | f 2>$null', 'x'); v('function f { [CmdletBinding()] param($X) "[$X]" }\n1 | f', /The input object cannot be bound to any parameters for the command/);
v('function f { param([Parameter(ValueFromPipelineByPropertyName)]$Name) process { $Name.ToUpper() } }\nGet-ChildItem Documents -File | f', 'BUDGET.XLSX\nNOTES.TXT\nREPORT.DOCX', F);
v('function f { param([Parameter(ValueFromPipelineByPropertyName)][Alias("FullName")]$Path) process { $Path } }\nGet-ChildItem Documents\\*.txt | f', 'C:\\Users\\Sam\\Documents\\notes.txt', F);
v(P + 'process { if ($X -eq 2) { return } $X } }\n1, 2, 3 | f', '1\n3');
v(P + 'process { $X } }\n1..5 | f | Select-Object -First 2', '1\n2');
v('"hi" | Out-String', 'hi'); v('("a", "b" | Out-String).Length', '4'); v('(Get-ChildItem Documents -File | Select-Object Name | Out-String) -match "notes"', 'True', F);

/* -WhatIf and -Confirm */
const D = 'function f {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($P)\n  if ($PSCmdlet.ShouldProcess($P, "Delete")) { Remove-Item $P; "gone" }\n}\n', D2 = D.replace('ess)]', 'ess, ConfirmImpact = "High")]');
v(D + 'f todo.txt -WhatIf\nTest-Path todo.txt', 'What if: Performing the operation "Delete" on target "todo.txt".\nTrue', '@text todo.txt | x');
v(D + 'f todo.txt\nTest-Path todo.txt', 'gone\nFalse', '@text todo.txt | x');
v(D + 'f todo.txt -Confirm\nn\nTest-Path todo.txt', /Performing the operation "Delete" on target "todo\.txt"\.[\s\S]*: n\nTrue$/, '@text todo.txt | x');
v(D2 + 'f todo.txt\ny\nTest-Path todo.txt', /: y\ngone\nFalse$/, '@text todo.txt | x');
v(D2 + 'f todo.txt -Confirm:$false', 'gone', '@text todo.txt | x');
v('function f { [CmdletBinding(SupportsShouldProcess)] param() Remove-Item todo.txt }\nf -WhatIf\nTest-Path todo.txt', /^What if: Performing the operation "Remove File" on target "C:\\Users\\Sam\\todo\.txt"\.\nTrue$/, '@text todo.txt | x');
v('function f { [CmdletBinding()] param() 1 }\nf -WhatIf', /parameter name 'WhatIf'/);
const D3 = 'function f {\n  [CmdletBinding(SupportsShouldProcess, ConfirmImpact = "High")]\n  param()\n  foreach ($x in 1, 2, 3) { if ($PSCmdlet.ShouldProcess($x, "Do")) { "did $x" } }\n}\n';
v(D3 + 'f\na', /: a\ndid 1\ndid 2\ndid 3$/); v(D3 + 'f\ny\nl', /did 1[\s\S]*: l$/); v(D3 + 'f\nn\ny\nn', /: y\ndid 2\n[\s\S]*: n$/);

/* dates */
v('$d = Get-Date\n$d.AddDays(30).ToString("yyyy-MM-dd")\n$d.AddDays(-7).DayOfWeek\n$d.AddMonths(3).Month', '2027-01-08\nWednesday\n3');
v('[datetime]"03/12/2026"', '12 March 2026 00:00:00'); v('Get-Date "03/12/2026"', '03 December 2026 00:00:00'); v('[datetime]"25 December 2026"', '25 December 2026 00:00:00');
v('[datetime]"soon"', /Cannot convert value "soon" to type "System\.DateTime"/);
v('([datetime]"2026-12-25" - (Get-Date)).Days', '15'); v('(New-TimeSpan -Start 2026-12-01 -End 2026-12-25).Days', '24'); v('(New-TimeSpan -End "2026-12-25").Days', '15');
v('(Get-ChildItem Downloads -File | Where-Object LastWriteTime -lt (Get-Date).AddDays(-60)).Count', '6', F);

/* splatting */
v('$a = @{ Path = "Documents"; Filter = "*.txt"; Name = $true }\nGet-ChildItem @a', 'notes.txt', F);
v('function f { param($A, $B) "$A $B" }\n$x = @{ B = 2; A = 1 }\nf @x', '1 2');

/* scheduled tasks */
const TK = (x, trig) => '$do = New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -File C:\\Users\\Sam\\' + x + '"\n$at = New-ScheduledTaskTrigger ' + (trig || '-Daily -At 6pm') + '\nRegister-ScheduledTask Job -Action $do -Trigger $at | Out-Null\n';
const LOGS = '@text log.ps1 | Add-Content $PSScriptRoot\\\\log.txt \"$PSScriptRoot|$((Get-Location).Path)\"\n@policy RemoteSigned'.replace('\\\\', '\\');
v(TK('log.ps1') + 'Start-ScheduledTask Job\nGet-Content log.txt\n(Get-ScheduledTaskInfo Job).LastTaskResult', /^C:\\Users\\Sam\|C:\\Windows\\System32\n0$/i, LOGS);
v(TK('log.ps1') + '(Get-ScheduledTaskInfo Job).LastTaskResult', '267011', LOGS);
v(TK('log.ps1') + '(Get-ScheduledTaskInfo Job).NextRunTime', '09 December 2026 18:00:00', LOGS);
v(TK('log.ps1', '-Weekly -DaysOfWeek Friday -At 16:30') + '(Get-ScheduledTaskInfo Job).NextRunTime', '11 December 2026 16:30:00', LOGS);
v(TK('log.ps1') + TK('log.ps1'), /Cannot create a file when that file already exists/, LOGS);
v(TK('log.ps1') + 'Unregister-ScheduledTask Job\ny\nGet-ScheduledTask Job', /No MSFT_ScheduledTask objects found with property 'TaskName' equal to 'Job'/, LOGS);
v(TK('log.ps1') + 'Unregister-ScheduledTask Job -Confirm:$false\n(Get-ScheduledTask Job 2>$null).Count', '0', LOGS);
v(TK('exit3.ps1') + 'Start-ScheduledTask Job\n(Get-ScheduledTaskInfo Job).LastTaskResult', '3', '@text exit3.ps1 | exit 3\n@policy RemoteSigned');
v('powershell.exe -NoProfile -File .\\two.ps1\n$LASTEXITCODE', '2\n5', '@text two.ps1 | 2\\nexit 5\n@policy RemoteSigned');
v('powershell.exe -NoProfile -Command "1 + 2"', '3');
v('powershell.exe -File .\\a.ps1', /cannot be loaded because running scripts is disabled/, '@text a.ps1 | 1');

/* modules */
const TOOLS = '@text Tools.psm1 | function Get-A { "a" + (Get-B) }\\nfunction Get-B { "b" }\\nExport-ModuleMember -Function Get-A\n@policy RemoteSigned';
v('Import-Module .\\Tools.psm1\nGet-A\n(Get-Command -Module Tools).Name', 'ab\nGet-A', TOOLS);
v('Import-Module .\\Tools.psm1\nGet-B', /'Get-B' is not recognized/, TOOLS);
v('Get-A', /'Get-A' is not recognized/, TOOLS);
v('Import-Module .\\Tools.psm1\nRemove-Module Tools\nGet-A', /'Get-A' is not recognized/, TOOLS);
v('Import-Module .\\Tools.psm1', /cannot be loaded because running scripts is disabled/, TOOLS.replace(/\n@policy.*/, ''));
v('Import-Module .\\Tools.psm1\nSet-Content Tools.psm1 \'function Get-A { "new" }\'\nImport-Module .\\Tools.psm1\nGet-A\nImport-Module .\\Tools.psm1 -Force\nGet-A', 'ab\nnew', TOOLS);
const HOMEM = '$m = "$HOME\\Documents\\WindowsPowerShell\\Modules"\nNew-Item -ItemType Directory $m\\Tools | Out-Null\nCopy-Item Tools.psm1 $m\\Tools\n';
v(HOMEM + 'Get-A', 'ab', TOOLS + '\n@files'); v(HOMEM + 'Get-B', /'Get-B' is not recognized/, TOOLS + '\n@files');
v(HOMEM.replace('$m\\Tools | Out', '$m\\Other | Out').replace('$m\\Tools\n', '$m\\Other\n') + 'Get-A', /'Get-A' is not recognized/, TOOLS + '\n@files');
v(HOMEM + '(Get-Module Tools -ListAvailable).Version.ToString()', '0.0', TOOLS + '\n@files');
v(HOMEM + 'New-ModuleManifest $m\\Tools\\Tools.psd1 -RootModule Tools.psm1 -ModuleVersion 1.2.0 -FunctionsToExport Get-A\n(Get-Module Tools -ListAvailable).Version.ToString()\nGet-A', '1.2.0\nab', TOOLS + '\n@files');
v('Import-Module .\\P.psm1\nCreate-X', /^WARNING: The names of some imported commands from the module 'P' include unapproved verbs[\s\S]*\nx$/, '@text P.psm1 | function Create-X { "x" }\n@policy RemoteSigned');
v('(Get-Verb).Count\n(Get-Verb new).Group\n(Get-Verb create, build, make).Count', '98\nCommon\n0');
v('($env:PSModulePath -split ";").Count', '3');
v('(Find-Module ImportExcel).Name\nInstall-Module ImportExcel -Scope CurrentUser\ny\n(Get-Module ImportExcel -ListAvailable).Name', /^ImportExcel\n[\s\S]*Untrusted repository[\s\S]*: y\nImportExcel$/);
v('Install-Module ImportExcel', /Administrator rights are required to install modules/);

/* what the course's words and the IT support course's PC still do */
const it = (code) => WIN.run(code, { setup: '@ps' }).screen;
['New-TimeSpan -Days 2', 'Import-Module x', 'Get-Verb', 'Write-Verbose x', 'Out-String', 'Unregister-ScheduledTask x'].forEach(c => t('IT support: ' + c, it(c), /Loop’s practice PC doesn’t have that command/));

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
