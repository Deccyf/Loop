// The PowerShell course's Level 2 on its practice PC:  node t_ps2.js
// Functions and what they hand back, JSON as 5.1 writes it, Select-String, patterns, errors in their place and $Error, number formats,
// variables in unquoted paths, and the judging that Level 2 added (`also` and `only`).
const W = require('./sim-win.js').ps;
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + '\n  want: ' + want); } };
const out = (code, setup) => { const r = W.run(code, { setup: setup || '' }); return r.outs.map(x => String(x).replace(/\s+$/, '').replace(/^\n+/, '')).filter(Boolean).join('\n'); };
const v = (code, want, setup) => t(code.split('\n').slice(0, 3).join(' / ').slice(0, 90), out(code, setup), want);
const LOG = '@text log.txt | 09:00 INFO start\\n09:01 ERROR disk full\\n09:02 INFO end\\n09:03 ERROR no paper';

/* functions: what's handed back, and what only goes to the screen */
v('function f { Write-Host "note"; 5 }\n$x = f\n"x is $x"', 'note\nx is 5');
v('function f { Write-Host "note"; 5 }\n(f) + 1', 'note\n6');
v('function f { Write-Host "note"; "a"; "b" }\nf | ForEach-Object { "[$_]" }', 'note\n[a]\n[b]');
v('function f { Write-Warning "careful"; 5 }\n$x = f\n$x.GetType().Name', 'WARNING: careful\nInt32');
v('function f { "text"; 5 }\n$x = f\n$x.Count', '2');
v('function f { param($a, $b = 2) "$a-$b" }\nf 1\nf 1 5\nf -b 7 -a 3', '1-2\n1-5\n3-7');
v('function f { param($a) return $a * 2; "never" }\nf 4', '8');
v('function f { param([int]$n) $n }\nf two', /parameter 'n'\. Cannot convert value "two"[\s\S]*char:3\n\+ f two\n\+   ~~~/);
v('function f { param($a) "a=$a args=$args" }\nf -x 3', 'a=3 args=-x');
v('$t = 100\nfunction s { $t = 5 }\ns\n$t', '100');
v('.\\t.ps1\nGet-Two', /Get-Two : The term 'Get-Two' is not recognized/, '@text t.ps1 | function Get-Two { 2 }\n@policy RemoteSigned');
v('. .\\t.ps1\nGet-Two', '2', '@text t.ps1 | function Get-Two { 2 }\n@policy RemoteSigned');
v('Set-Location Documents\n. ..\\t.ps1\nGet-Two', '2', '@text t.ps1 | function Get-Two { 2 }\n@policy RemoteSigned');

/* JSON */
v('[PSCustomObject]@{ Name = "Tea"; Tags = @("hot", "wet"); Size = @{ w = 3 }; None = $null; Ok = $true } | ConvertTo-Json',
  '{\n    "Name":  "Tea",\n    "Tags":  [\n                 "hot",\n                 "wet"\n             ],\n    "Size":  {\n                 "w":  3\n             },\n    "None":  null,\n    "Ok":  true\n}');
v('@{ a = @(1,2) } | ConvertTo-Json -Compress', '{"a":[1,2]}');
v('"it\'s <b>" | ConvertTo-Json', '"it\\u0027s \\u003cb\\u003e"');
v('$j = Get-Content s.json -Raw | ConvertFrom-Json\n$j.name\n$j.tags[1]\n$j.size.w + 1', 'Loop\nb\n4', '@text s.json | {\\n  "name": "Loop",\\n  "tags": ["a", "b"],\\n  "size": { "w": 3 }\\n}');
v('$m = \'[{"p":2},{"p":3}]\' | ConvertFrom-Json\n$m.Count\n($m | Where-Object p -gt 2).p', '2\n3');
v('"hello" | ConvertFrom-Json', /^ConvertFrom-Json : Invalid JSON primitive: hello\./);
v('$s = Get-Content s.json -Raw | ConvertFrom-Json\n$s.n = 5\n$s | ConvertTo-Json | Set-Content s.json\n(Get-Content s.json -Raw | ConvertFrom-Json).n', '5', '@text s.json | {"n": 1}');

/* CSV */
v('Import-Csv s.csv | Export-Csv t.csv\nGet-Content t.csv', '#TYPE System.Management.Automation.PSCustomObject\n"a","b"\n"1","x, y"', '@text s.csv | a,b\\n1,"x, y"');
v('$r = Import-Csv s.csv\n$r[0].c + $r[1].c\n[double]$r[0].c + $r[1].c\n($r | Measure-Object c -Sum).Sum', '12.54.2\n16.7\n16.7', '@text s.csv | c\\n12.5\\n4.2');
v('(Import-Csv s.csv | Sort-Object c).c -join " "\n(Import-Csv s.csv | Sort-Object { [double]$_.c }).c -join " "', '12.50 3.40 9.80\n3.40 9.80 12.50', '@text s.csv | c\\n3.40\\n12.50\\n9.80');

/* text and patterns */
v('"a,b,c" -split ",", 2', 'a\nb,c');
v('"a1b22c" -split "\\d+"', 'a\nb\nc');
v('"John Smith" -replace "(\\w+) (\\w+)", \'$2, $1\'', 'Smith, John');
v('"John Smith" -replace "(\\w+) (\\w+)", "$2, $1"', ',');
v('"abc" -replace "b", \'[$0]\'', 'a[b]c');
v('"a-b" -match \'(?<left>\\w)-(\\w)\'\n$Matches.left\n$Matches[1]', 'True\na\nb');
v('"a" -match "*.jpg"', /^parsing "\*\.jpg" - Quantifier \{x,y\} following nothing\./);
v('"a(b" -replace "(", "-"', /^The regular expression pattern \( is not valid\./);
v('"INVOICE" -match "invoice"\n"INVOICE" -cmatch "invoice"', 'True\nFalse');
v('Select-String log.txt -Pattern "ERROR"', 'log.txt:2:09:01 ERROR disk full\nlog.txt:4:09:03 ERROR no paper', LOG);
v('(Select-String log.txt -Pattern "ERROR").Count\n(Select-String "error" log.txt)[0].LineNumber\nSelect-String "error" log.txt -CaseSensitive', '2\n2', LOG);
v('Get-Content log.txt | Select-String paper', '09:03 ERROR no paper', LOG);
v('Select-String "ERROR (.+)" log.txt | ForEach-Object { $_.Matches[0].Groups[1].Value }', 'disk full\nno paper', LOG);
v('Select-String "x" nope.txt', /^Select-String : Cannot find path 'C:\\Users\\Sam\\nope\.txt' because it does not exist\./);
v('Select-String "1.0" log.txt -SimpleMatch\nif (Select-String "paper" log.txt -Quiet) { "found" }', 'found', LOG);

/* errors: where they fall, what catch hears, $Error */
v('foreach ($f in "Documents\\notes.txt", "nope.txt") {\n  $x = Get-Item $f\n  "tried $f"\n}', /^tried Documents\\notes\.txt\nGet-Item : [\s\S]*\ntried nope\.txt$/);
v('try { Get-Item nope } catch { "caught" }', /^Get-Item : Cannot find path/);
v('try { Get-Item nope -ErrorAction Stop } catch { $_.Exception.Message } finally { "done" }', 'Cannot find path \'C:\\Users\\Sam\\nope\' because it does not exist.\ndone');
v('$Error.Count\nGet-Item nope -ErrorAction SilentlyContinue\nGet-Item nada\n$Error[0].Exception.Message', /^0\nGet-Item : [\s\S]*\nCannot find path 'C:\\Users\\Sam\\nada' because it does not exist\.$/);
v('Rename-Item nope.jpg x.jpg', /^Rename-Item : Cannot rename because item at 'nope\.jpg' does not exist\./);
v('.\\t.ps1 Fotos', /^No folder called Fotos\nAt C:\\Users\\Sam\\t\.ps1:2 char:33/, '@text t.ps1 | param($Folder)\\nif (-not (Test-Path $Folder)) { throw "No folder called $Folder" }\\n"never"\n@policy RemoteSigned');

/* number formats and dates */
v('(12.5).ToString("0.00")\n"{0:00}" -f 7\n"{0:#,##0.0}" -f 12345.67', '12.50\n07\n12,345.7');
v('[datetime]"25/12/2026"', /^Cannot convert value "25\/12\/2026" to type "System\.DateTime"/);
v('(Get-Date "25/12/2026").Month', '12');

/* a variable in an unquoted path */
v('$n = "notes.txt"\nTest-Path Documents\\$n\n$d = "Documents"\nTest-Path $d\\$n\nTest-Path $d\\notes.txt\nTest-Path .\\$d\\$n', 'True\nTrue\nTrue\nTrue');
v('$f = Get-Item Documents\\notes.txt\nWrite-Host $f.Name $f.Length\nWrite-Host copy-$($f.Name)', 'notes.txt 94\ncopy-notes.txt');
v('Test-Path $env:USERPROFILE\\Documents\nTest-Path C:\\"Program Files"\nTest-Path C:\\Program` Files', 'True\nTrue\nTrue');
v('"cost: $5."', 'cost: .');

/* judging: `also` tries other calls out of sight, `only` wants the answer and nothing more */
const F = { show: true, also: [['f 10', 'use the variable']], sol: 'function f { param($n) $n * 2 }\nf 4' };
t('also: right', W.check(F, 'function f($n) { return 2 * $n }\nf 4').ok, true);
t('also: only the example', W.check(F, 'function f($n) { 8 }\nf 4').msg, 'use the variable');
const O = { show: true, only: true, sol: '("a/b" -split "/")[-1]' };
t('only: right', W.check(O, '("a/b" -split "/")[1]').ok, true);
t('only: too much', W.check(O, '"a/b" -split "/"').ok, false);
t('without only, more is fine', W.check({ show: true, say: true, sol: O.sol }, '"a/b" -split "/"').ok, true);

/* help */
['Select-String', 'ConvertTo-Json', 'ConvertFrom-Json', 'Import-Csv', 'Export-Csv', 'Group-Object', 'Write-Warning', 'Write-Host'].forEach(c => t('Get-Help ' + c, out('Get-Help ' + c), new RegExp('SYNOPSIS\\n    \\S[\\s\\S]*' + c + ' \\[')));
t('help sheet', W.help('function f { param($a) $a }\ntry { f 1 } catch { throw "x" }', '').join('\n'), /function Get-Name[\s\S]*param\(\$Path[\s\S]*try \{ \} catch[\s\S]*throw/);
console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
