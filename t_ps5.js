// The PowerShell course's Level 5 on its practice PC:  node t_ps5.js
// Tests with Pester, classes and enums, version numbers, fast collections, advice from PSScriptAnalyzer, signatures, repositories,
// Get-Help and Get-Command for a module's commands, how all of it is judged, and that a hidden check leaves the PC as it found it.
const WIN = require('./sim-win.js'), W = WIN.ps;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) || want.test(got.replace(/\s+/g, ' ')) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + '\n  want: ' + want); } };
const out = (code, setup) => { const r = W.run(code, { setup: setup || '' }); if (r.sim.setupErr) return 'SETUP: ' + r.sim.setupErr; return r.outs.map(x => String(x).replace(/[ \t]+$/gm, '').replace(/\s+$/, '').replace(/^\n+/, '')).filter(Boolean).join('\n'); };
const v = (code, want, setup) => t(code.split('\n').slice(0, 9).join(' / ').slice(0, 150), out(code, setup), want);
const chk = (sol, mine, s) => { const r = W.check(Object.assign({ sol: sol }, s), mine); return r.ok ? 'ok' : r.msg; };
const F = '@files', text = (name, s) => '@text C:\\Users\\Sam\\' + name + ' | ' + s.replace(/\n/g, '\\n');

/* classes */
const ROOM = 'class Room {\n  [string]$Name\n  [int]$Seats = 4\n  [string] Card() { return "$($this.Name): $($this.Seats)" }\n}\n';
v(ROOM + '$r = [Room]::new()\n$r.Name = "Hall"\n$r.Card()', 'Hall: 4');
v(ROOM + '$r = [Room]@{ Name = "Hall"; Seats = "12" }\n$r.Seats + 1\n$r.GetType().Name\n$r -is [Room]', '13\nRoom\nTrue');
v(ROOM + '$r = [Room]::new()\n$r.Seets = 9', /The property 'Seets' cannot be found on this object\. Verify that the property exists and can be set\./);
v(ROOM + '$r = [Room]::new()\n$r.Seats = "many"', /Cannot convert value "many" to type "System\.Int32"/);
v(ROOM + '[Room]@{ Name = "Hall"; Colour = "red" }', /The property 'Colour' was not found for the 'Room' object\. The settable properties are: \[Name <System\.String>\], \[Seats <System\.Int32>\]\./);
v(ROOM + '[Room]::new("Hall")', /Cannot find an overload for "new" and the argument count: "1"\./);
v(ROOM + '$a = [Room]::new()\n$b = $a\n$b.Seats = 50\n$a.Seats', '50');
v('class P { [int]$N\n P([int]$n) { $this.N = $n }\n P([int]$a, [int]$b) { $this.N = $a * $b } }\n[P]::new(3).N\n[P]::new(3, 4).N', '3\n12');
v('class C { [int]$N = 0\n [void] Up() { $this.N++ } }\n$c = [C]::new()\n$c.Up(); $c.Up()\n$c.N', '2');
v('class C { [int] Two() { "noise"; return 2 } }\n[C]::new().Two()', '2');
v('class A { [string] ToString() { return "an A" } }\n"$([A]::new())"', 'an A');
v('class A { [string]$X }\n"$([A]::new())"', 'A');
v('class A { static [int] Add([int]$x, [int]$y) { return $x + $y } }\n[A]::Add(2, 3)', '5');
v('$m = @{ a = 1 }\n[Nope]::new()', /Unable to find type \[Nope\]\./);
v('class A { [datetime]$D }\n[A]::new().D.Year\n[A]::new().D -eq [datetime]::MinValue\n([datetime]"2026-12-25" - [A]::new().D).Days\n[A]::new() | ConvertTo-Json', '1\nTrue\n739974\n{\n    "D":  "\\/Date(-62135596800000)\\/"\n}');

/* enums */
const ST = 'enum State { Ready\n OnLoan\n Broken }\n';
v(ST + '[State]$s = "onloan"\n"$s"\n[int]$s\n$s -eq "OnLoan"', 'OnLoan\n1\nTrue');
v(ST + '[State]$s = "Lost"', /Unable to match the identifier name Lost to a valid enumerator name\. Specify one of the following enumerator names and try again:\s+Ready, OnLoan, Broken/);
v(ST + '[enum]::GetNames([State]) -join ","', 'Ready,OnLoan,Broken');
v(ST + '[State]2\n[State]::Ready -lt [State]::Broken', 'Broken\nTrue');
v('enum Size { Small = 5\n Big = 10\n Huge }\n[int][Size]::Huge', '11');

/* versions, and lengths of time */
v('[version]"1.10.0" -gt [version]"1.9.0"\n"1.10.0" -gt "1.9.0"', 'True\nFalse');
v('([version]"2.5.1").Major\n([version]"2.5.1").Build\n([version]"2.5").Build', '2\n1\n-1');
v('"1.9.0", "1.10.0", "1.2.0" | Sort-Object { [version]$_ }', '1.2.0\n1.9.0\n1.10.0');
v('[version]"soon"', /Cannot convert value "soon" to type "System\.Version"/);
v('[timespan]::FromMinutes(90).TotalHours\n([datetime]"2026-12-11" + [timespan]::FromDays(7)).Day', '1.5\n18');

/* quick collections */
v('$l = [Collections.Generic.List[int]]::new()\n$l.Add(3); $l.Add(4)\n$l.Count\n$l -join "-"', '2\n3-4');
v('$l = [Collections.Generic.List[int]]::new()\n$l.Add("x")', /Cannot convert (argument "item", with )?value:? "x"/);
v('$s = [Collections.Generic.HashSet[string]]::new()\n$s.Add("a")\n$s.Add("a")\n$s.Count\n$s.Contains("a")\n$s.Contains("A")', 'True\nFalse\n1\nTrue\nFalse');
v('$x = foreach ($i in 1..3) { $i * 2 }\n$x.Count\n$x -join ","', '3\n2,4,6');
v('(Measure-Command { $l = @(); foreach ($i in 1..10000) { $l += $i } }).TotalSeconds -gt (Measure-Command { $l = foreach ($i in 1..10000) { $i } }).TotalSeconds', 'True');

/* Pester */
const P = '@pester', HIRE = 'function Get-Cost {\n  param([int]$m)\n  if ($m -lt 0) { throw "Minutes can\'t be negative" }\n  if ($m -le 30) { return 0 }\n  [math]::Ceiling(($m - 30) / 30)\n}';
const T = (body) => P + '\n' + text('hire.ps1', HIRE) + '\n' + text('hire.Tests.ps1', 'BeforeAll { . $PSScriptRoot\\hire.ps1 }\nDescribe "Get-Cost" {\n' + body + '\n}');
const R = '$r = Invoke-Pester .\\hire.Tests.ps1 -PassThru -Output None\n"$($r.Result) $($r.PassedCount) $($r.FailedCount) $($r.SkippedCount)"';
v(R, 'Passed 1 0 0', T('It "a" { Get-Cost 20 | Should -Be 0 }'));
v(R, 'Failed 1 1 0', T('It "a" { Get-Cost 20 | Should -Be 0 }\nIt "b" { Get-Cost 20 | Should -Be 1 }'));
v(R, 'Passed 3 0 0', T('It "<m> costs <c>" -ForEach @(\n@{ m = 30; c = 0 }\n@{ m = 31; c = 1 }\n@{ m = 61; c = 2 }) { Get-Cost $m | Should -Be $c }'));
v(R, 'Passed 1 0 0', T('It "a" { { Get-Cost -5 } | Should -Throw "*negative*" }'));
v(R, 'Failed 0 1 0', T('It "a" { { Get-Cost 5 } | Should -Throw }'));
v(R, 'Passed 1 0 1', T('It "a" { 1 | Should -Be 1 }\nIt "b" -Skip { 1 | Should -Be 2 }'));
v(R, 'Passed 1 0 0', T('It "a" { }'));
v('$r = Invoke-Pester .\\hire.Tests.ps1 -PassThru -Output None\n$r.Failed[0].ErrorRecord[0].Exception.Message', 'Expected 1, but got 0.', T('It "a" { Get-Cost 20 | Should -Be 1 }'));
v('1 | Should -Be 2', /Expected 2, but got 1\./, P); v('"a", "b" | Should -HaveCount 3', /Expected a collection with size 3, but got collection with size 2/, P); v('"Hello" | Should -BeExactly "hello"', /Expected strings to be the same/, P);
v('"Hello" | Should -Be "hello"\n5 | Should -BeGreaterThan 3\n$null | Should -BeNullOrEmpty\n"abc" | Should -Match "b"\n"abc" | Should -BeLike "a*"\n$true | Should -BeTrue\n5 | Should -Not -Be 6\n"end"', 'end', P);
const DOCK = 'function Get-Dock { param($d)\n  $b = Invoke-RestMethod https://api.town.example/bikes\n  @($b | Where-Object dock -eq $d).Count }', M = (body) => P + '\n' + text('hire.ps1', DOCK) + '\n' + text('hire.Tests.ps1', 'BeforeAll { . $PSScriptRoot\\hire.ps1\nMock Invoke-RestMethod { [PSCustomObject]@{ dock = "Park" } } }\nDescribe "d" {\n' + body + '\n}');
v(R, 'Passed 2 0 0', M('It "a" { Get-Dock Park | Should -Be 1 }\nIt "b" { Get-Dock Park; Should -Invoke Invoke-RestMethod -Times 1 -Exactly }'));
v(R, 'Failed 0 1 0', M('It "b" { Get-Dock Park; Should -Invoke Invoke-RestMethod -Times 2 -Exactly }'));
v(R, 'Passed 1 0 0', '@web down\n' + M('It "a" { Get-Dock Park | Should -Be 1 }'));
v(R + '\nTest-Path one.txt', 'Passed 2 0 0\nFalse', T('It "a" { Set-Content TestDrive:\\one.txt "x"; Get-Content TestDrive:\\one.txt | Should -Be "x" }\nIt "b" { $PSScriptRoot | Should -Be $HOME }'));
v('Invoke-Pester', /No test files were found/, P); v('Invoke-Pester .\\x.Tests.ps1', /not recognized as the name of a cmdlet/, F);

/* PSScriptAnalyzer */
const AN = '@analyzer', rules = (s, extra) => out('(Invoke-ScriptAnalyzer .\\x.ps1' + (extra || '') + ').RuleName -join ","', AN + '\n' + text('x.ps1', s));
t('advice: none', rules('Get-ChildItem $HOME'), ''); t('advice: an alias', rules('gci $HOME | ? Length -gt 1'), 'PSAvoidUsingCmdletAliases,PSAvoidUsingCmdletAliases');
t('advice: never used', rules('$a = 1\n$b = 2\n$b'), 'PSUseDeclaredVarsMoreThanAssignments'); t('advice: used in a string', rules('$a = 1\n"$a"'), '');
t('advice: $null on the right', rules('$x = Get-Item a\nif ($x -eq $null) { 1 }'), 'PSPossibleIncorrectComparisonWithNull'); t('advice: $null on the left', rules('$x = 1\nif ($null -eq $x) { 1 }'), '');
t('advice: an empty catch', rules('try { Get-Item x } catch { }'), 'PSAvoidUsingEmptyCatchBlock'); t('advice: a filled catch', rules('try { Get-Item x } catch { "no" }'), '');
t('advice: Write-Host', rules('Write-Host "hi"'), 'PSAvoidUsingWriteHost'); t('advice: Invoke-Expression', rules('$c = "ls"\nInvoke-Expression $c'), 'PSAvoidUsingInvokeExpression');
t('advice: a verb of its own', rules('function Fetch-Thing { 1 }'), 'PSUseApprovedVerbs'); t('advice: several things', rules('function Get-Things { 1 }'), 'PSUseSingularNouns');
t('advice: a plain password', rules('$p = ConvertTo-SecureString "secret" -AsPlainText -Force\n$p'), 'PSAvoidUsingConvertToSecureStringWithPlainText');
t('advice: left out', rules('Write-Host "hi"\ngci', ' -ExcludeRule PSAvoidUsingWriteHost'), 'PSAvoidUsingCmdletAliases'); t('advice: only one rule', rules('Write-Host "hi"\ngci', ' -IncludeRule PSAvoidUsingWriteHost'), 'PSAvoidUsingWriteHost');
t('advice: excused', rules("[Diagnostics.CodeAnalysis.SuppressMessageAttribute('PSAvoidUsingWriteHost', '')]\nparam()\nWrite-Host 1"), '');
v('Invoke-ScriptAnalyzer .\\x.ps1 -Fix | Out-Null\nGet-Content x.ps1', 'Get-ChildItem $HOME', AN + '\n' + text('x.ps1', 'gci $HOME')); v('(Invoke-ScriptAnalyzer .\\x.ps1).Severity', 'ParseError', AN + '\n' + text('x.ps1', 'if (1 { 2 }'));

/* signatures */
const S1 = '@policy RemoteSigned\n' + text('a.ps1', '"hello"'), CERT = '$c = Get-ChildItem Cert:\\CurrentUser\\My -CodeSigningCert\n', SIGN = CERT + 'Set-AuthenticodeSignature a.ps1 $c | Out-Null\n';
v('(Get-AuthenticodeSignature a.ps1).Status', 'NotSigned', S1); v(SIGN + '(Get-AuthenticodeSignature a.ps1).Status\n.\\a.ps1', 'Valid\nhello', S1);
v(SIGN + 'Add-Content a.ps1 "# x"\n(Get-AuthenticodeSignature a.ps1).Status', 'HashMismatch', S1); v(SIGN + SIGN.split('\n')[1] + '\n(Select-String a.ps1 -Pattern "Begin signature").Count', '1', S1);
v('Set-ExecutionPolicy AllSigned -Scope Process -Force\n.\\a.ps1', /a\.ps1 is not digitally signed/, S1); v(SIGN + 'Set-ExecutionPolicy AllSigned -Scope Process -Force\nGet-ExecutionPolicy\n.\\a.ps1', 'AllSigned\nhello', S1);
v(SIGN + 'Add-Content a.ps1 "# x"\nSet-ExecutionPolicy AllSigned -Scope Process -Force\n.\\a.ps1', /might have been changed by an unauthorized user or process/, S1);
v('$c = New-SelfSignedCertificate -Subject "CN=Me" -Type CodeSigningCert -CertStoreLocation Cert:\\CurrentUser\\My\n(Set-AuthenticodeSignature a.ps1 $c).Status', 'UnknownError', S1);
v('Set-ExecutionPolicy RemoteSigned -Scope Process -Force\nGet-ExecutionPolicy -Scope Process\nGet-ExecutionPolicy -Scope CurrentUser', 'RemoteSigned\nRestricted', '@policy Restricted');

/* repositories */
const MOD = 'New-Item T -ItemType Directory\n' + text('T\\T.psm1', 'function Get-T { "one" }') + '\nNew-ModuleManifest T\\T.psd1 -RootModule T.psm1 -ModuleVersion 1.0.0 -Author Sam -Description "A tool" -FunctionsToExport Get-T', SH = '@shelf office\n@policy RemoteSigned\n' + MOD, PUB = 'Publish-Module -Path .\\T -Repository Office\n';
v('Get-PSRepository | Select-Object -ExpandProperty Name', 'PSGallery', '@shelf'); v('Register-PSRepository Office -SourceLocation \\\\files\\Shared\\Modules -InstallationPolicy Trusted\n(Get-PSRepository Office).InstallationPolicy', 'Trusted', '@shelf');
v('Register-PSRepository Office -SourceLocation \\\\files\\Shared\\Modules', /Module Repository 'Office' exists\./, '@shelf office');
v(PUB + '(Find-Module T -Repository Office).Version.ToString()', '1.0.0', SH); v(PUB + PUB, /1\.0\.0.*(already|equal)/s, SH);
v(PUB + 'Install-Module T -Repository Office -Scope CurrentUser\nGet-T\n(Get-InstalledModule T).Version.ToString()', 'one\n1.0.0', SH);
v(PUB + 'Install-Module T -Repository Office -Scope CurrentUser\nUpdate-ModuleManifest T\\T.psd1 -ModuleVersion 1.10.0\n' + PUB + 'Update-Module T\n(Get-Module T -ListAvailable | Sort-Object Version -Descending)[0].Version.ToString()', '1.10.0', SH);
v('Update-ModuleManifest T\\T.psd1 -ModuleVersion 2.0.0\n$m = Test-ModuleManifest T\\T.psd1\n"$($m.Version) $($m.Author) $($m.Description)"', '2.0.0 Sam A tool', SH);
v('Find-Module Nope -Repository Office', /No match was found for the specified search criteria and module name 'Nope'/, SH);

/* help for a module's own commands */
v('Get-Help Invoke-Pester -Examples', /Every test in this folder/, P); v('Get-Help Invoke-ScriptAnalyzer', /Evaluates a script or module/, AN); v('(Get-Command Invoke-Pester, Get-Item).Count', '2', P); v('Get-Command Invoke-Pester', /not recognized/, F);
const sheet = (sol, setup) => W.help(sol, setup || '').map(x => x.split('\n')[0]).join('|');
t('sheet: tests', sheet('Describe "x" { It "<n> is one" -ForEach @(@{ n = 1 }) { $n | Should -Be 1 } }', P), /-ForEach @\(/); t('sheet: not > for <n>', /> file\.txt/.test(sheet('Describe "x" { It "<n> is one" -ForEach @(@{ n = 1 }) { $n | Should -Be 1 } }', P)), false);
t('sheet: > still there', sheet('Get-Date > now.txt'), /> file\.txt/); t('sheet: only what the answer says', sheet('# a.ps1\n. .\\b.ps1', text('b.ps1', 'Get-Random -Minimum 1 -Maximum 2') + '\n@script a.ps1'), /^((?!Get-Random).)*$/);

/* judging */
const J = { setup: S1 }, SG = CERT + 'Set-AuthenticodeSignature a.ps1 $c';
t('judged: signed', chk(SG, SG.replace('a.ps1 $c', '-FilePath .\\a.ps1 -Certificate $c'), J), 'ok'); t('judged: not signed', chk(SG, CERT, J), /isn’t signed yet/); t('judged: changed since', chk(SG, SG + '\nAdd-Content a.ps1 "# x"', J), /Signing comes last|changed after/);
t('judged: signed when nobody asked', chk('Get-Item a.ps1', SG, J), /wasn’t asked for/);
t('judged: a signed manifest', chk(CERT + 'Update-ModuleManifest T\\T.psd1 -ModuleVersion 2.0.0\nSet-AuthenticodeSignature T\\T.psd1 $c', CERT + 'Set-AuthenticodeSignature T\\T.psd1 $c\nUpdate-ModuleManifest T\\T.psd1 -ModuleVersion 2.0.0', { setup: SH }), /isn’t signed yet/);
t('judged: on the shelf', chk(PUB, PUB, { setup: SH }), 'ok'); t('judged: not on the shelf', chk(PUB, 'Test-Path T', { setup: SH }), 'T 1.0.0 isn’t on the shelf yet: `Publish-Module` puts it there.');
const REG = 'Register-PSRepository Office -SourceLocation \\\\files\\Shared\\Modules -InstallationPolicy Trusted';
t('judged: a repository', chk(REG, REG, { setup: '@shelf' }), 'ok'); t('judged: not trusted', chk(REG, REG.replace(' -InstallationPolicy Trusted', ''), { setup: '@shelf' }), /should be Trusted/); t('judged: none', chk(REG, 'Get-PSRepository', { setup: '@shelf' }), /no repository called Office/);

/* mistakes in the writing: what's said, in plain words, and that nothing gets away */
const tip = c => { const r = W.run(c, {}); return r.err ? W.friendly(r.err).tip : 'no error'; }, det = c => W.friendly(W.run(c, {}).err).detail;
t('tip: ==', tip('$x = 1\nif ($x == 1) { 2 }'), /To ask whether two things are the same, use `-eq`/); t('tip: 5 = 5', tip('5 = 5'), /can be given a value with `=`/); t('tip: =>', tip('$x = 1\nif ($x => 1) { 2 }'), /`-gt`, `-lt`, `-ge` or `-le`/);
t('tip: &&', tip('echo a && echo b'), /has no `&&`/); t('tip: a & b', tip('echo a & b'), /`&` in it needs quotes/); t('tip: no brackets', tip('if $x { 1 }'), /come round brackets/); t('tip: no curly brackets', tip('.\\a.ps1'), /doesn’t|in this folder|know/);
t('tip: a colon', tip('"$a: b"'), /curly|Curly/); t('tip: two pipes', tip('Get-Item a | | b'), /nothing on one side of a `\|`/); t('tip: a value after a pipe', tip('Get-Item a | 5'), /After a `\|` comes a command/); t('tip: no catch', tip('try { 1 } 5'), /needs a `catch/);
t('tip: a hash table', tip('$h = @{ a 1 }'), /`@\{ name = value/); t('tip: too much', tip('1 2'), /wasn’t expecting that/); t('what went wrong, on one line', det('5 = 5'), 'The assignment expression is not valid.'); t('the message is found under the place', det('if $x { 1 }'), "Missing '(' after 'if' in if statement.");
t('what went wrong, for a command', det('Get-Servise'), "Get-Servise : The term 'Get-Servise' is not recognized as the name of a cmdlet, function, script file, or operable program.");
const DEEP = /The script failed due to call depth overflow\.[\s\S]*FullyQualifiedErrorId : CallDepthOverflow/;
v('function A { A }\nA', DEEP); v('function A { A; A; "x" }\nA', DEEP); v('$f = { & $f }\n& $f', DEEP); v('.\\a.ps1', DEEP, '@policy RemoteSigned\n' + text('a.ps1', '.\\\\a.ps1')); v('class A { [int] F() { return $this.F() } }\n[A]::new().F()', DEEP); v('function A { try { A } catch { "caught" } }\nA', 'caught');
v('function F($n) { if ($n -le 1) { 1 } else { $n * (F ($n - 1)) } }\nF 100', '9.33262154439441E+157'); t('tip: never stops', tip('function A { A }\nA'), /needs an `if` that says when it’s done/);
v('$n = 5\nif ($n > 3) { "yes" } else { "no" }\nGet-ChildItem 3 | ForEach-Object Name', 'no\n3'); v('$n = Get-Date > now.txt\n"[$n]"\nTest-Path now.txt', '[]\nTrue');
v('switch -File a.txt { "one" { 1 } default { "$_?" } }', '1\ntwo?', text('a.txt', 'one\ntwo')); v('switch -foo (1) { 1 { 2 } }', /The parameter foo is not valid for the switch statement\.[\s\S]*InvalidSwitchFlag/); v('switch -File { 1 { 2 } }', /Unexpected token '\{'/); t('switch -File waits', W.run('switch -File', {}).screen.split('\n').pop(), '>> ');
v('$null', ''); v('1, $null, 2', '1\n2'); v('Get-ScriptAnalyzerRule PSAvoidGlobalVars | Format-List', /RuleName {4}: PSAvoidGlobalVars\nSeverity {4}: Warning\nDescription : Checks that global variables are not used\./, '@analyzer');
t('the rules, in a table', out('Get-ScriptAnalyzerRule PSAvoidGlobalVars', '@analyzer').split('\n').slice(0, 4).join('\n'), 'RuleName                            Severity        Description                                                  Source\n' + ' '.repeat(113) + 'Name\n--------                            --------        -----------                                                  ------\nPSAvoidGlobalVars                   Warning         Checks that global variables are not used. Global variables  PS');

/* a hidden check puts the PC back */
const back = W.run('Get-Content a.txt', { setup: text('a.txt', 'mine') }).sim;
t('check: sees its own file', back.probe(text('a.txt', 'yours') + '\nGet-Content a.txt').trim(), 'yours'); t('check: puts it back', back.probe('Get-Content a.txt').trim(), 'mine');
back.probe('@web down\nTest-Path x'); t('check: the site is up again', back.probe('(Invoke-RestMethod https://api.town.example/weather).now').trim(), '7'); back.probe(text('b.txt', 'new') + '\nTest-Path b.txt'); t('check: a new file is gone', back.probe('Test-Path b.txt').trim(), 'False');

/* and none of it on the IT support PC */
const it = (code) => WIN.run(code, { setup: '@ps' }).screen;
['Set-AuthenticodeSignature x', 'New-SelfSignedCertificate', 'Register-PSRepository x', 'Publish-Module x'].forEach(c => t('IT support: ' + c, it(c), /Loop’s practice PC doesn’t have that command|is not recognized/));

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
