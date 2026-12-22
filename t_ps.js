// The PowerShell course's side of the practice PC: objects, text, files, scripts and help, as Windows PowerShell 5.1 does them.  node t_ps.js
const W = require('./sim-win.js').ps, WIN = require('./sim-win.js');
let n = 0, bad = 0;
const show = v => JSON.stringify(v);
const run = (code, setup) => { const r = W.run(code, { setup: setup || '' }); if (r.sim.setupErr) throw new Error(r.sim.setupErr); return r; };
const out = (code, setup) => { const o = run(code, setup).outs; return String(o[o.length - 1]).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, ''); };
const is = (what, got, want) => { n++; if (want instanceof RegExp ? !want.test(got) : got !== want) { bad++; console.log('FAIL ' + what + '\n  got:  ' + show(got) + '\n  want: ' + want); } };
const v = (code, want, setup) => is(code.replace(/\n/g, ' / '), out(code, setup), want);
const DL = '@files\n@cd C:\\Users\\Sam\\Downloads';

/* it opens in PowerShell, and sums are done as .NET does them */
is('the prompt', W.run('', { live: true }).screen, 'PS C:\\Users\\Sam> ');
v('10 / 4', '2.5'); v('10 / 3', '3.33333333333333'); v('10 % 4', '2'); v('2 + 3 * 4', '14'); v('1GB / 1MB', '1024'); v('0.1 + 0.2', '0.3'); v('[int]2.5', '2'); v('[int]3.5', '4'); v('[math]::Round(2.345, 2)', '2.34'); v('[math]::Floor(7.9)', '7'); v('[math]::Pow(2, 10)', '1024');
v('"5" + 3', '53'); v('5 + "3"', '8'); v('[int]"5" + 3', '8'); v('"ab" * 3', 'ababab'); v('5 + "x"', /^Cannot convert value "x" to type "System\.Int32"\. Error: "Input string was not in a correct format\."/); v('5 / 0', /^Attempted to divide by zero\./); v('"" -eq $null', 'False');
/* text */
v('$n = "Sam"; "Hi $n"', 'Hi Sam'); v("$n = 'Sam'; 'Hi $n'", 'Hi $n'); v('$n = "Sam"; "${n}: $($n.Length)"', 'Sam: 3'); v('$n = "Sam"; "$n: x"', /Variable reference is not valid/); v('"It costs `$5"', 'It costs $5');
v('$f = Get-Item Documents\\notes.txt; "$f.Length"', 'C:\\Users\\Sam\\Documents\\notes.txt.Length'); v('foreach ($f in Get-ChildItem Documents -File) { "$f" }', 'budget.xlsx\nnotes.txt\nreport.docx'); v('foreach ($f in Get-ChildItem Documents\\*.txt) { "$f" }', 'C:\\Users\\Sam\\Documents\\notes.txt');
v('"hello".ToUpper()', 'HELLO'); v('"a b".Replace(" ", "-")', 'a-b'); v('"hello".Substring(1, 3)', 'ell'); v('"hello".Substring(9)', /Exception calling "Substring" with "1" argument\(s\)/); v('"hello".IndexOf("l")', '2'); v('"  x ".Trim() + "|"', 'x|'); v('"7".PadLeft(3, "0")', '007'); v('"a,b;c".Split(",;")', 'a\nb\nc'); v('"hello"[0]', 'h'); v('"hello"[-1]', 'o');
v('"x".Fly()', /does not contain a method named 'Fly'/); v('$nothing.ToUpper()', /You cannot call a method on a null-valued expression/); v('"{0} of {1}" -f 2, 5', '2 of 5');
/* lists and pairs */
v('$a = 1, 2, 3; $a[-1]', '3'); v('$a = 1, 2, 3; $a[0..1]', '1\n2'); v('$a = 1, 2; $a += 3; $a.Count', '3'); v('$a = 1, 2; $a.Add(3)', /Collection was of a fixed size/); v('$a = "b", "a"; ($a | Sort-Object) -join ","', 'a,b'); v('"a", "b" -contains "A"', 'True'); v('"b", "a", "B" | Sort-Object -Unique', 'a\nb');
v('$h = [ordered]@{ Jo = 1; Al = 2 }; $h.Keys', 'Jo\nAl'); v('$h = @{ Jo = 1 }; $h["jo"]', '1'); v('$h = @{ Jo = 1 }; $h["Sam"] = 5; $h.Sam', '5'); v('$h = @{ Jo = 1 }; $h.ContainsKey("Jo")', 'True'); v('$h = @{ Jo = 1 }; $h.Add("Jo", 2)', /Item has already been added/); v('$h = @{}; $h.Count', '0'); v('$x = $null; $x[0]', /Cannot index into a null array/);
/* types */
v('(5).GetType().Name', 'Int32'); v('"5".GetType().Name', 'String'); v('(1, 2).GetType().Name', 'Object[]'); v('(5000000000).GetType().Name', 'Int64'); v('"5" -is [int]', 'False'); v('5 -is [int]', 'True'); v('("5" -as [int]) + 1', '6'); v('(Get-Item Documents).GetType().Name', 'DirectoryInfo');
v('"a" | Get-Member -MemberType Property', /TypeName: System\.String[\s\S]*Length Property\s+int Length \{get;\}/); v('Get-ChildItem Documents | Get-Member -Name Length', /TypeName: System\.IO\.FileInfo[\s\S]*Length Property/); v('Get-Member', /You must specify an object for the Get-Member cmdlet/);
/* dates */
v('(Get-Date).DayOfWeek', 'Wednesday'); v('(Get-Date).AddDays(1).Day', '10'); v('((Get-Date "2026-12-25") - (Get-Date)).Days', '15'); v('"$((Get-Date).AddMonths(-6).Month)"', '6');
/* decisions, and the = that should have been -eq */
v('if (3 -gt 2) { "y" } else { "n" }', 'y'); v('$n = 3; if ($n = 0) { "y" } else { "$n" }', '0'); v('($n = 4)', '4'); v('"sam" -eq "Sam"', 'True'); v('"sam" -ceq "Sam"', 'False'); v('"invoice-1.pdf" -like "invoice-*"', 'True'); v('"abc123" -match "\\d+"; $Matches[0]', 'True\n123'); v('Get-Item nope; $?', /\n?False$/);
/* the pipeline */
v('(Get-ChildItem | Where-Object { $_.Length -gt 100MB }).Name', 'team-video.mp4\nWindows11.iso', DL); v('(Get-ChildItem | Measure-Object Length -Sum).Sum', '7871107604', DL); v('"a b", "c" | Measure-Object -Word', /Words[\s\S]*3/); v('Get-ChildItem | Sort-Object Length | Select-Object -First 1 -ExpandProperty Name', 'team-list.csv', DL); v('"a", 2 | Measure-Object -Sum', /Input object "a" is not numeric/);
v('1..3 | ForEach-Object { $_ * 2 }', '2\n4\n6'); v('(Get-ChildItem | Group-Object Extension | Where-Object Count -eq 3).Name', '.jpg\n.pdf', DL);
/* files: wildcards, pipeline input, rehearsals and errors */
v('Get-ChildItem *.pdf -Name', 'boarding-pass.pdf\ninvoice-1043.pdf\ninvoice-1044.pdf', DL); v('(Get-ChildItem C:\\Users\\Sam -Recurse -Filter *.pdf).Count', '5', DL); v('(Get-ChildItem -Recurse -File).Count', '8'); v('Get-ChildItem Documents -Include *.txt', ''); v('(Get-ChildItem Documents\\* -Include *.txt).Name', 'notes.txt'); v('(Get-ChildItem -Exclude *.jpg, *.pdf).Count', '5', DL);
v('Remove-Item *.jpg -WhatIf', /^What if: Performing the operation "Remove File" on target "C:\\Users\\Sam\\Downloads\\beach-01\.jpg"\./, DL); v('Remove-Item *.jpg -WhatIf; (Get-ChildItem).Count', /11$/, DL); v('Remove-Item *.jpg; (Get-ChildItem).Count', '8', DL); v('Get-ChildItem *.jpg | Remove-Item; Test-Path *.jpg', 'False', DL);
v('New-Item -ItemType Directory P | Out-Null; Get-ChildItem *.jpg | Move-Item -Destination P; (Get-ChildItem P).Count', '3', DL); v('Move-Item *.jpg P -WhatIf', /"Move File" on target "Item: C:\\Users\\Sam\\Downloads\\beach-01\.jpg Destination: C:\\Users\\Sam\\Downloads\\P"/, DL);
v('Get-ChildItem *.jpg | Rename-Item -NewName { $_.Name.Replace("beach", "sea") }; Get-ChildItem *.jpg -Name', 'sea-01.jpg\nsea-02.jpg\nsea-03.jpg', DL); v('Rename-Item beach-01.jpg beach-02.jpg', /Cannot create a file when that file already exists/, DL); v('Copy-Item beach-01.jpg beach-01.jpg', /Cannot overwrite the item .* with itself/, DL);
v('New-Item notes.txt; New-Item notes.txt', /New-Item : The file 'C:\\Users\\Sam\\notes\.txt' already exists\./); v('New-Item -ItemType Directory Documents', /An item with the specified name C:\\Users\\Sam\\Documents already exists/); v('New-Item -ItemType Directory a\\b\\c | Out-Null; Test-Path a\\b\\c', 'True'); v('Move-Item Documents\\notes.txt nope\\x\\', /Could not find a part of the path/);
v('Copy-Item Documents D2; (Get-ChildItem D2).Count', '0'); v('Copy-Item Documents D2 -Recurse; (Get-ChildItem D2).Count', '4'); v('Remove-Item C:\\Windows\\System32', /denied|children/i); v('Get-Item nope.txt', /Cannot find path 'C:\\Users\\Sam\\nope\.txt' because it does not exist/); v('Get-ChildItem | Where-Object Name -eq Documents | Get-ChildItem -Name', 'Invoices\nbudget.xlsx\nnotes.txt\nreport.docx');
{ const r = run('Remove-Item Documents'); is('a folder with things in it asks first', /has children and the Recurse parameter was not specified/.test(r.screen), true); is('no keeps it', out('Remove-Item Documents\nn\nTest-Path Documents'), 'True'); is('yes deletes it', out('Remove-Item Documents\ny\nTest-Path Documents'), 'False'); }
v('Get-ChildItem C:\\Windows\\System32 -Recurse -ErrorAction SilentlyContinue | Out-Null; "ok"', 'ok'); v('Set-Content a.txt "x"; Set-Content a.txt "y"; Add-Content a.txt "z"; Get-Content a.txt', 'y\nz'); v('Get-ChildItem Documents\\*.txt | Get-Content -TotalCount 1', /^Printer/);
/* finding things out */
v('Get-Alias ls', /Alias\s+ls -> Get-ChildItem/); v('Get-Alias nope', /cannot find a matching alias because an alias with the name 'nope' does not exist/); v('Get-Help Get-ChildItem -Examples', /Example 1[\s\S]*Get-ChildItem -Directory/); v('Get-Help gci', /NAME\n {4}Get-ChildItem/); v('Get-Command *rename*', /Rename-Item/); v('$PSVersionTable.PSVersion.Major', '5');
v('Compare-Object 1 2', /practice PC doesn’t have that command/); v('Get-Rubbish', /is not recognized as the name of a cmdlet/); v('$a = Get-Random -Minimum 1 -Maximum 7; $a -ge 1 -and $a -le 6', 'True');
/* scripts */
v('.\\hi.ps1', /running scripts is disabled on this system/, '@text hi.ps1 | "hi"'); v('hi.ps1', /Suggestion \[3,General\]/, '@text hi.ps1 | "hi"\n@policy RemoteSigned'); v('.\\hi.ps1', 'hi', '@text hi.ps1 | "hi"\n@policy RemoteSigned');
{ const r = run('param($who)\n"Hello, $who"', '@script hi.ps1 Jo'); is('a script task is run as a file, with its arguments', r.screen, 'PS C:\\Users\\Sam> .\\hi.ps1 Jo\nHello, Jo\nPS C:\\Users\\Sam> '); is('an error in a script names its line', run('"a"\nGet-Item nope', '@script hi.ps1').screen, /At C:\\Users\\Sam\\hi\.ps1:2 char:1/); is('and is listed there', r.sim.probe('Test-Path hi.ps1').trim(), 'True'); }
/* the app's side */
is('Get-Help is short outside this course', /------- Example/.test(WIN.run('Get-Help Get-ChildItem', { setup: '@ps' }).screen), false);
is('a session asks for more inside a block', W.run('foreach ($n in 1..2) {', { live: true }).more, 1);
is('the help sheet lists cmdlets and the language', W.help('$f = Get-Item Documents\\notes.txt\n"Size: $($f.Length)"').length >= 4, true);
{ const vm = require('vm'), fs = require('fs'), c = { console }; vm.createContext(c); ['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-win.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
  const KN = vm.runInContext(/^var (\w+)/m.exec(fs.readFileSync(__dirname + '/core.js', 'utf8'))[1], c), t = KN.tokenize ? KN.tokenize('$a = 5GB # note\nGet-Item "x $a" -Name [int]3', 'ps') : null; const k = (t || []).filter(x => x.s.trim()).map(x => x.t + ':' + x.s.trim()); is('the colours', ['b:$a', 'n:5GB', 'c:# note', 'k:Get-Item', 's:"x $a"', 'b:-Name', 'b:[int]', 'n:3'].every(x => k.includes(x)), true); is('and nothing is lost', (t || []).map(x => x.s).join(''), '$a = 5GB # note\nGet-Item "x $a" -Name [int]3'); }
console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
