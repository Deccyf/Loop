/* PowerShell, Level 5 (units ps17 to ps20): trust it. Tests that run themselves, with Pester; classes and enums of your own; finding out
   what's slow, and making it quick; and what a script needs before other people run it: advice, a signature, and a place to get it from.
   On the same practice PC (language `ps`, sim-win.js). Pester's words are Pester 6.2.0's, and a class's errors are PowerShell's own.
   The practice PC doesn't time itself: Measure-Command counts the work a script does, so everyone gets the same figures, and the lessons
   say so. The bike hire (bikes.csv, trips.csv, and /bikes and /trips on the town's site) is made up, like the town.
   A set-up's '@script NAME > COMMAND' saves the answer as that file, then runs the command. A hidden check that starts with '@text' and a
   new line swaps a file first: that's how a test is tested, on a script with a mistake in it. */
var PS5_TEXT = function (name, code) { return '@text C:\\Users\\Sam\\' + name + ' | ' + code.replace(/\\n/g, '\\\\n').replace(/\n/g, '\\n'); };
/* what a ride costs: right, and with a mistake in it */
var PS5_HIRE = '# hire.ps1\nfunction Get-HireCost {\n  param([int]$Minutes)\n  if ($Minutes -le 30) { return 0 }\n  [math]::Ceiling(($Minutes - 30) / 30)\n}';
var PS5_HIRE_X = PS5_HIRE.replace('{\n  param([int]$Minutes)', '{\n  param([int]$Minutes)\n  if ($Minutes -lt 0) {\n    throw "Minutes can\'t be negative"\n  }');
var PS5_BAD = function (a, b, from) { return PS5_TEXT('hire.ps1', (from || PS5_HIRE_X).replace(a, b)) + '\n'; };
var PS5_FAILS = '(Invoke-Pester $HOME\\hire.Tests.ps1 -PassThru -Output None).FailedCount -gt 0';
var PS5_HEAD = '# hire.Tests.ps1\nBeforeAll {\n  . $PSScriptRoot\\hire.ps1\n}\nDescribe "Get-HireCost" {\n';
var PS5_T1 = PS5_HEAD + '  It "is free for 20 minutes" {\n    Get-HireCost 20 | Should -Be 0\n  }\n}';
var PS5_T2 = PS5_HEAD + '  It "is free for 20 minutes" {\n    Get-HireCost 20 | Should -Be 0\n  }\n  It "is still free at 30 minutes" {\n    Get-HireCost 30 | Should -Be 0\n  }\n  It "costs 1 from 31 minutes" {\n    Get-HireCost 31 | Should -Be 1\n  }\n}';
var PS5_T3 = PS5_HEAD + '  It "costs <cost> for <min> minutes" -ForEach @(\n    @{ min = 20; cost = 0 }\n    @{ min = 30; cost = 0 }\n    @{ min = 31; cost = 1 }\n    @{ min = 60; cost = 1 }\n    @{ min = 61; cost = 2 }\n  ) {\n    Get-HireCost $min | Should -Be $cost\n  }\n}';
var PS5_LOG = '# log.ps1\nfunction Add-Ride {\n  param($Path, $Bike, [int]$Minutes)\n  Add-Content $Path "$Bike,$Minutes"\n}';
var PS5_LOGT = '# log.Tests.ps1\nBeforeAll { . $PSScriptRoot\\log.ps1 }\nDescribe "Add-Ride" {\n  It "adds a line to the file" {\n    Add-Ride TestDrive:\\rides.txt "B07" 25\n    Get-Content TestDrive:\\rides.txt |\n      Should -Be "B07,25"\n  }\n}';
var PS5_DOCK = '# dock.ps1\nfunction Get-DockCount {\n  param($Dock)\n  $url = "https://api.town.example/bikes"\n  $bikes = Invoke-RestMethod $url\n  @($bikes | Where-Object dock -eq $Dock).Count\n}';
var PS5_DOCKT = '# dock.Tests.ps1\nBeforeAll {\n  . $PSScriptRoot\\dock.ps1\n  Mock Invoke-RestMethod {\n    [PSCustomObject]@{ id = "B1"; dock = "Park" }\n    [PSCustomObject]@{ id = "B2"; dock = "Park" }\n    [PSCustomObject]@{ id = "B3"; dock = "Mill" }\n  }\n}\nDescribe "Get-DockCount" {\n';
var PS5_DOCKS = PS5_DOCKT + '  It "counts the bikes at one dock" {\n    Get-DockCount "Park" | Should -Be 2\n  }\n}';
/* the build: a message about the bins, whose tests find a mistake */
var PS5_BINS_X = '# bins.ps1\nfunction Get-BinMessage {\n  param($Street, [datetime]$Today = (Get-Date))\n  $url = "https://api.town.example/bins"\n  $ask = @{ street = $Street }\n  $bin = Invoke-RestMethod $url -Body $ask\n  $next = [datetime]$bin.next\n  if ($next.Day -eq $Today.Day + 1) {\n    "Put the $($bin.colour) bin out tonight"\n  } else {\n    "No bins tonight"\n  }\n}';
var PS5_BINS = PS5_BINS_X.replace('$next.Day -eq $Today.Day + 1', '($next - $Today.Date).Days -eq 1');
var PS5_BINS_D = PS5_BINS.replace('  $bin = Invoke-RestMethod $url -Body $ask\n', '  try {\n    $bin = Invoke-RestMethod $url -Body $ask\n  } catch {\n    return "The town\'s site isn\'t answering"\n  }\n');
var PS5_BRUN = '@pester\n@script bins.Tests.ps1 > Invoke-Pester .\\bins.Tests.ps1 -Output Detailed';
var PS5_BT0 = '# bins.Tests.ps1\nBeforeAll { . $PSScriptRoot\\bins.ps1 }\nDescribe "Get-BinMessage" {\n';
var PS5_BT1 = PS5_BT0 + '  Context "when the site answers" {\n    BeforeAll {\n      Mock Invoke-RestMethod {\n        [PSCustomObject]@{ next = "2026-12-10"; colour = "green" }\n      }\n    }\n    It "says so the night before" {\n      Get-BinMessage "Mill Lane" "2026-12-09" |\n        Should -Be "Put the green bin out tonight"\n    }\n    It "says no on other nights" {\n      Get-BinMessage "Mill Lane" "2026-12-07" |\n        Should -Be "No bins tonight"\n    }\n  }\n}';
var PS5_BT2 = PS5_BT0 + '  Context "when the site answers" {\n    It "on <today>, for <next>, says <say>" -ForEach @(\n      @{ today = "2026-12-09"; next = "2026-12-10"; say = "Put*tonight" }\n      @{ today = "2026-12-07"; next = "2026-12-10"; say = "No bins*" }\n      @{ today = "2026-12-31"; next = "2027-01-01"; say = "Put*tonight" }\n      @{ today = "2026-12-10"; next = "2027-01-11"; say = "No bins*" }\n    ) {\n      Mock Invoke-RestMethod {\n        [PSCustomObject]@{ next = $next; colour = "green" }\n      }\n      Get-BinMessage "Mill Lane" $today | Should -BeLike $say\n    }\n  }\n}';
var PS5_BT3 = PS5_BT2.replace(/\n\}$/, '\n  Context "when it doesn\'t" {\n    BeforeAll {\n      Mock Invoke-RestMethod { throw "No answer" }\n    }\n    It "says so, and carries on" {\n      Get-BinMessage "Mill Lane" |\n        Should -Be "The town\'s site isn\'t answering"\n    }\n    It "asks once, about the right street" {\n      Get-BinMessage "Mill Lane"\n      Should -Invoke Invoke-RestMethod -Times 1 -Exactly -ParameterFilter {\n        $Body.street -eq "Mill Lane"\n      }\n    }\n  }\n}');
var PS5_BFAIL = '(Invoke-Pester $HOME\\bins.Tests.ps1 -PassThru -Output None).FailedCount';
/* classes: a laptop, then the build, a list of what's been lent */
var PS5_LAP = 'class Laptop {\n  [string]$Name\n  [int]$Memory\n}\n';
var PS5_LOAN0 = 'class Loan {\n  [string]$Item\n  [datetime]$Due\n  Loan([string]$item, [datetime]$due) {\n    $this.Item = $item\n    $this.Due = $due\n  }\n';
var PS5_L_TOP = 'class Loan {\n  [string]$Item\n  [string]$Who\n  [datetime]$Due\n';
var PS5_L_ALL = '$loans = @(\n  [Loan]::new("LAP-03", "Priya", "2026-12-16")\n  [Loan]::new("LAP-07", "Tom", "2026-12-06")\n  [Loan]::new("CAM-01", "Aisha", "2026-12-11")\n)\n';
var PS5_L_NEW = '  Loan([string]$item, [string]$who, [datetime]$due) {\n    $this.Item = $item\n    $this.Who = $who\n    $this.Due = $due\n  }\n  [int] DaysLeft() {\n    return ($this.Due - (Get-Date).Date).Days\n  }\n';
var PS5_L0 = '# loans.ps1\n' + PS5_L_TOP + '}\n' + PS5_L_ALL + 'foreach ($loan in $loans) {\n  "$($loan.Item): $($loan.DaysLeft())"\n}';
var PS5_L1 = PS5_L0.replace(PS5_L_TOP, function () { return PS5_L_TOP + PS5_L_NEW; });
var PS5_L_DO = '  [void] Renew([int]$days) {\n    if ($this.DaysLeft() -lt 0) {\n      throw "$($this.Item) is late, so it can\'t be renewed"\n    }\n    $this.Due = $this.Due.AddDays($days)\n  }\n  [string] ToString() {\n    $left = $this.DaysLeft()\n    $when = "$left days left"\n    if ($left -lt 0) { $when = "$(-$left) days late" }\n    return "$($this.Item): $($this.Who), $when"\n  }\n';
var PS5_L2 = '# loans.ps1\n' + PS5_L_TOP + PS5_L_NEW + PS5_L_DO + '}\n' + PS5_L_ALL + '$loans[0].Renew(7)\nforeach ($loan in $loans) {\n  "$loan"\n}';
var PS5_L3 = '# loans.ps1\nparam($Renew)\n' + PS5_L_TOP + PS5_L_NEW + PS5_L_DO + '}\n$file = "$PSScriptRoot\\loans.csv"\n$loans = Import-Csv $file | ForEach-Object {\n  [Loan]::new($_.Item, $_.Who, $_.Due)\n}\nif ($Renew) {\n  $one = $loans | Where-Object Item -eq $Renew\n  $one.Renew(7)\n  $due = @{\n    Name       = "Due"\n    Expression = { $_.Due.ToString("yyyy-MM-dd") }\n  }\n  $loans | Select-Object Item, Who, $due |\n    Export-Csv $file -NoTypeInformation\n}\nforeach ($loan in $loans) {\n  "$loan"\n}';
var PS5_LCSV = 'Item,Who,Due\nLAP-03,Priya,2026-12-16\nLAP-07,Tom,2026-12-06\nCAM-01,Aisha,2026-12-11';
/* speed: the build is a report on the bike hire, which starts out taking nearly seven minutes */
var PS5_SEC = function (file, limit) { return '(Measure-Command { & $HOME\\' + file + ' }).TotalSeconds -lt ' + limit; };
var PS5_R_END = '$rides | Group-Object Model | Sort-Object Name |\n  ForEach-Object {\n    $sum = $_.Group | Measure-Object Minutes -Sum\n    [PSCustomObject]@{\n      Model   = $_.Name\n      Trips   = $_.Count\n      Minutes = $sum.Sum\n    }\n  }';
var PS5_R0 = '# report.ps1\n$api = "https://api.town.example"\n$trips = Invoke-RestMethod "$api/trips"\n$rides = @()\nforeach ($t in $trips) {\n  $bike = Invoke-RestMethod "$api/bikes/$($t.bike)"\n  $rides += [PSCustomObject]@{\n    Model   = $bike.model\n    Minutes = $t.minutes\n  }\n}\n' + PS5_R_END;
var PS5_R1 = PS5_R0.replace('$rides = @()\n', '$bikes = Invoke-RestMethod "$api/bikes"\n$rides = @()\n').replace('Invoke-RestMethod "$api/bikes/$($t.bike)"', '$bikes | Where-Object id -eq $t.bike');
var PS5_R2 = PS5_R1.replace('$rides = @()\nforeach', '$model = @{}\nforeach ($b in $bikes) { $model[$b.id] = $b.model }\n$rides = foreach').replace('  $bike = $bikes | Where-Object id -eq $t.bike\n', '').replace('$rides += [', '[').replace('$bike.model', '$model[$t.bike]');
var PS5_R3 = PS5_R2.replace('# report.ps1\n', '# report.ps1\nparam($Day)\n').replace('$trips = Invoke-RestMethod "$api/trips"', '$ask = @{}\nif ($Day) { $ask.day = $Day }\n$trips = Invoke-RestMethod "$api/trips" -Body $ask');
var PS5_DAYS = '# days.ps1\n$api = "https://api.town.example"\nforeach ($n in 1..8) {\n  $day = "2026-12-0$n"\n  $trips = Invoke-RestMethod "$api/trips"\n  $rides = @($trips | Where-Object day -eq $day)\n  "$($rides.Count) rides on $day"\n}';
var PS5_HOURS = '# hours.ps1\n$trips = Import-Csv $HOME\\trips.csv\n$rides = @()\nforeach ($t in $trips) {\n  $rides += [PSCustomObject]@{\n    Bike  = $t.bike\n    Hours = [math]::Round($t.minutes / 60, 2)\n  }\n}\n$rides | Sort-Object Hours -Descending |\n  Select-Object -First 3';
var PS5_DOCKS1 = '# docks.ps1\n$bikes = Import-Csv $HOME\\bikes.csv\n$trips = Import-Csv $HOME\\trips.csv\n$from = foreach ($t in $trips) {\n  $b = $bikes | Where-Object id -eq $t.bike\n  $b.dock\n}\n$from | Group-Object | Sort-Object Name |\n  Select-Object Name, Count';
/* ready to share: scripts for the checker, the office's certificate, and the toolbox that gets released */
var PS5_SWEEP = '# sweep.ps1\nparam($Folder)\n$count = 0\ngci $Folder -File |\n  Where-Object Length -eq 0 |\n  Remove-Item';
var PS5_PHONES = '# phones.ps1\n$count = 0\n$team = ipcsv Downloads\\team-list.csv\nforeach ($p in $team) {\n  if ($p.Extension -ne $null) {\n    echo "$($p.Name): $($p.Extension)"\n  }\n}';
var PS5_MENU = '# menu.ps1\n[Diagnostics.CodeAnalysis.SuppressMessageAttribute(\'PSAvoidUsingWriteHost\', \'\', Justification = \'The colours are the point\')]\nparam()\nWrite-Host "1  Backup" -ForegroundColor Green\nWrite-Host "2  Tidy up" -ForegroundColor Yellow';
var PS5_CERT = '(Get-ChildItem Cert:\\CurrentUser\\My -CodeSigningCert)';
var PS5_SCRIPTS = '@policy RemoteSigned\nNew-Item -ItemType Directory Scripts | Out-Null\n' + PS5_TEXT('Scripts\\backup.ps1', '# backup.ps1\nCopy-Item $HOME\\Documents D:\\ -Recurse') + '\n' + PS5_TEXT('Scripts\\sweep.ps1', PS5_SWEEP) + '\n' + PS5_TEXT('Scripts\\greet.ps1', '# greet.ps1\n"Good morning, $env:USERNAME"');
var PS5_SIGNED = PS5_SCRIPTS + '\nGet-ChildItem Scripts\\backup.ps1, Scripts\\sweep.ps1 | Set-AuthenticodeSignature -Certificate ' + PS5_CERT + ' | Out-Null\nAdd-Content Scripts\\sweep.ps1 "Remove-Item C:\\Backups -Recurse"';
var PS5_CHECK = '# check.ps1\nparam($Folder)\nGet-ChildItem "$Folder\\*.ps1" |\n  Get-AuthenticodeSignature |\n  Where-Object Status -ne "Valid" |\n  ForEach-Object {\n    [PSCustomObject]@{\n      Script = Split-Path $_.Path -Leaf\n      Status = $_.Status\n    }\n  }';
var PS5_TOOLS = '# SamTools.psm1\nfunction Format-Size {\n  <#\n  .SYNOPSIS\n  Turns a number of bytes into text.\n  #>\n  param([long]$Bytes)\n  if ($Bytes -lt 1MB) {\n    "$([math]::Round($Bytes / 1KB, 1)) KB"\n  } else {\n    "$([math]::Round($Bytes / 1MB, 1)) MB"\n  }\n}\nfunction Get-OldFile {\n  <#\n  .SYNOPSIS\n  Files nobody has changed for a while.\n  #>\n  param([string]$Path, [int]$Days = 90)\n  $before = (Get-Date).AddDays(-$Days)\n  Get-ChildItem $Path -File |\n    Where-Object LastWriteTime -lt $before\n}\nExport-ModuleMember -Function Format-Size, Get-OldFile';
var PS5_TOOLST = '# SamTools.Tests.ps1\nBeforeAll {\n  Import-Module $PSScriptRoot\\SamTools -Force\n}\nDescribe "SamTools" {\n  It "shows <bytes> bytes as <say>" -ForEach @(\n    @{ bytes = 2048; say = "2 KB" }\n    @{ bytes = 5MB; say = "5 MB" }\n  ) {\n    Format-Size $bytes | Should -Be $say\n  }\n  It "leaves a new file alone" {\n    Set-Content TestDrive:\\new.txt "hello"\n    Get-OldFile TestDrive:\\ | Should -BeNullOrEmpty\n  }\n}';
var PS5_KIT = '@pester\n@analyzer\n@shelf office\nNew-Item -ItemType Directory SamTools | Out-Null\n' + PS5_TEXT('SamTools\\SamTools.psm1', PS5_TOOLS) + '\n' + PS5_TEXT('SamTools.Tests.ps1', PS5_TOOLST) + '\nNew-ModuleManifest SamTools\\SamTools.psd1 -RootModule SamTools.psm1 -ModuleVersion 1.0.0 -Author "Sam Taylor" -Description "Tools for tidying folders" -FunctionsToExport Format-Size, Get-OldFile';
var PS5_KRUN = PS5_KIT + '\n@script release.ps1 1.1.0';
var PS5_KBAD = PS5_TEXT('SamTools\\SamTools.psm1', PS5_TOOLS.replace('-lt 1MB', '-gt 1MB')) + '\n', PS5_KRUDE = PS5_TEXT('SamTools\\SamTools.psm1', PS5_TOOLS.replace('Get-ChildItem $Path', 'gci $Path')) + '\n';
var PS5_KTRY = 'try { & $HOME\\release.ps1 1.1.0 *> $null; "carried on" } catch { "stopped" }';
var PS5_K0 = '# release.ps1\nparam([Parameter(Mandatory)][version]$Version)\n$ErrorActionPreference = "Stop"\n$module = "$PSScriptRoot\\SamTools"\n$tests = "$PSScriptRoot\\SamTools.Tests.ps1"\n\n';
var PS5_K1 = PS5_K0 + '$run = Invoke-Pester $tests -PassThru -Output None\nif ($run.FailedCount -gt 0) {\n  throw "Tests that failed: $($run.FailedCount)"\n}\n$advice = Invoke-ScriptAnalyzer $module -Severity Warning, Error\nif ($advice) {\n  throw "Advice to look at: $(@($advice).Count)"\n}\n"Tests and advice: all clear"';
var PS5_K2 = PS5_K1 + '\n\nUpdate-ModuleManifest "$module\\SamTools.psd1" -ModuleVersion $Version\n$cert = Get-ChildItem Cert:\\CurrentUser\\My -CodeSigningCert\nGet-ChildItem $module |\n  Set-AuthenticodeSignature -Certificate $cert |\n  ForEach-Object { "$(Split-Path $_.Path -Leaf): $($_.Status)" }';
var PS5_K3 = PS5_K2 + '\n\nPublish-Module -Path $module -Repository Office\n"SamTools $Version is on the shelf"';
COURSE_PS.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'ps17', title: 'Prove it works',
    lessons: [
      {
        id: 'ps17l1', title: 'A test that runs itself', blurb: 'Write down what should happen once, and let the PC check it every time',
        steps: [
          { t: 'learn', h: 'You test things already',
            md: 'You write a function, run it, look at the answer, and nod. Next month you change a line, and check only the part you changed.\n\n`Should` does the looking for you. A town bike is free for half an hour, then £1 for each half hour you start. So 45 minutes should be 1, and `Should` says nothing when that’s right.',
            setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE), code: '. .\\hire.ps1\nGet-HireCost 45\nGet-HireCost 45 | Should -Be 1' },
          { t: 'learn', h: 'It speaks up when it’s wrong', oops: true,
            md: '`Should` stops with an error, and the first line has all you need: what you expected, and what came back.\n\nThe rest is about the inside of Pester, the module that `Should` comes from. It’s what most people test PowerShell with.',
            setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE), code: '. .\\hire.ps1\nGet-HireCost 45 | Should -Be 2' },
          { t: 'learn', h: 'Get today’s Pester',
            md: 'Windows comes with a Pester from years ago, and tests are written differently now. So install the new one, once.\n\nMicrosoft signed the old one, and the new one comes from the people who write it. `-SkipPublisherCheck` says you know that. This PC has it ready in every lesson from here on.',
            code: 'Install-Module Pester -Scope CurrentUser `\n  -Force -SkipPublisherCheck\nGet-Module Pester -ListAvailable' },
          { t: 'learn', h: 'A file full of tests', fig: 'ps-test',
            md: 'Tests live beside the script, in a file that ends `.Tests.ps1`.\n\n- `Describe` says what’s being tested.\n- Each `It` is one test, with a name in plain words.\n- `BeforeAll` runs first, and loads the script. `$PSScriptRoot` is the folder that the test file is in.\n\n`Invoke-Pester` runs them all.',
            setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE) + '\n' + PS5_TEXT('hire.Tests.ps1', PS5_T1), code: 'Get-Content hire.Tests.ps1\nInvoke-Pester .\\hire.Tests.ps1' },
          { t: 'blank', q: 'Finish this test', code: '___ "Get-Age" {\n  ___ "is 0 for a file made today" {\n    Get-Age .\\new.txt | ___ -Be 0\n  }\n}', gaps: ['Describe', 'It', 'Should'], opts: ['Describe', 'It', 'Should', 'BeforeAll', 'Test'],
            why: 'Read out loud, it nearly makes a sentence: “Get-Age: it is 0 for a file made today.” That’s why the words are what they are.' },
          { t: 'code', asScript: true, setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE) + '\n@script hire.Tests.ps1 > Invoke-Pester .\\hire.Tests.ps1 -Output Detailed', q: 'Add two tests to hire.Tests.ps1.',
            md: 'hire.ps1 is ready, and has no mistakes in it. Test the two places where it changes its mind:\n\n- 30 minutes is still free\n- 31 minutes costs 1', starter: PS5_T1,
            must: [[/get-hirecost\s+(-minutes\s+)?30\b/i, 'Test 30 minutes: `Get-HireCost 30 | Should -Be 0`.'], [/get-hirecost\s+(-minutes\s+)?31\b/i, 'Test 31 minutes: `Get-HireCost 31 | Should -Be 1`.']],
            also: [['(Invoke-Pester $HOME\\hire.Tests.ps1 -PassThru -Output None).Result', 'hire.ps1 is right, so all your tests should pass. Read what the failed one expected, and what it got.'], [PS5_BAD('-le 30) { return 0 }\n  [math]::Ceiling(($Minutes - 30)', '-lt 30) { return 0 }\n  [math]::Ceiling(($Minutes - 29)', PS5_HIRE) + PS5_FAILS, 'If half an hour started to cost £1, your tests would still pass. Say what 30 minutes should cost, with `Should -Be 0`.'], [PS5_BAD('-le 30', '-le 35', PS5_HIRE) + PS5_FAILS, 'If somebody made 35 minutes free, your tests would still pass. Say what 31 minutes should cost, with `Should -Be 1`.']],
            nudge: 'Each test is an `It` of its own, inside the `Describe`, with one line that uses `Should`.',
            hint: '`It "costs 1 from 31 minutes" { Get-HireCost 31 | Should -Be 1 }`, and another like it for 30.',
            sol: PS5_T2,
            why: 'Loop also ran your tests on two copies of hire.ps1 with a mistake put in, to see whether they’d notice. A test that can’t fail isn’t testing anything.' },
          { t: 'learn', h: 'Reading a failure',
            md: 'Somebody has changed hire.ps1. Without `-Output Detailed`, Pester only names the tests that failed.\n\nEach has a name, then what went wrong, then the line to look at. The name alone nearly tells you what to mend, if you named it well.',
            setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE.replace('-le 30', '-le 35')) + '\n' + PS5_TEXT('hire.Tests.ps1', PS5_T2), code: 'Invoke-Pester .\\hire.Tests.ps1' },
          { t: 'learn', h: 'More ways to ask', oops: true,
            md: '`-Be` wants the same value, and capitals don’t matter. There’s more to choose from:\n\n- `-BeLike` and `-Match`, for patterns\n- `-Contain`, for a list\n- `-BeGreaterThan` and `-BeLessThan`\n- `-Exist`, for a file\n- `-BeNullOrEmpty`, for nothing at all\n\n`-Not` turns any of them round. Only the last line here is wrong.',
            setup: '@pester', code: '"report-12.txt" | Should -BeLike "*.txt"\n1, 2, 3 | Should -Contain 2\n"Documents" | Should -Exist\n5 | Should -Not -BeGreaterThan 3' },
          { t: 'order', q: 'You’ve found a mistake in a script. Put these in order, so that it can’t come back without anyone noticing',
            lines: ['Write a test that shows the mistake', 'Run it, and watch it fail', 'Mend the script', 'Run it again, and watch it pass'],
            why: 'If you never see it fail, you don’t know that it was looking in the right place. Afterwards it stays in the file, on guard.' },
          { t: 'fix', asScript: true, setup: '@pester\n' + PS5_TEXT('hire.Tests.ps1', PS5_T2.replace(/\n\}$/, '\n  It "costs 2 from 61 minutes" {\n    Get-HireCost 61 | Should -Be 2\n  }\n}')) + '\n@script hire.ps1 > Invoke-Pester .\\hire.Tests.ps1', q: 'The tests have found a mistake in hire.ps1. Run them, and mend it.',
            md: 'The tests are right. It’s £1 for each half hour that’s been started.',
            starter: PS5_HIRE.replace('Ceiling', 'Floor'),
            also: [['(Invoke-Pester $HOME\\hire.Tests.ps1 -PassThru -Output None).FailedCount', 'A test still fails. It says how many minutes, what the cost should be, and what it was.'], ['. $HOME\\hire.ps1; (20, 30, 31, 60, 61, 90, 91 | ForEach-Object { Get-HireCost $_ }) -join " "', 'The tests pass, and other rides cost the wrong amount now. 60 minutes should cost 1, and 91 should cost 3.']],
            nudge: 'Both failures are a pound short. Look at which way the sum is rounded.',
            hint: '`[math]::Floor` rounds down. `[math]::Ceiling` rounds up, so a half hour that’s only just started counts.',
            sol: PS5_HIRE }
        ]
      },
      {
        id: 'ps17l2', title: 'Test the awkward parts', blurb: 'The edges, the errors, the files, and a website that isn’t there',
        steps: [
          { t: 'learn', h: 'One test, many rows',
            md: 'Mistakes like edges: just before a limit, right on it, just past it. That’s a lot of tests that are nearly the same.\n\n`-ForEach` takes a list of hash tables, and runs the test once for each. A name in `< >` is filled in from the row, so you can tell which one failed.',
            setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE_X) + '\n' + PS5_TEXT('hire.Tests.ps1', PS5_HEAD + '  It "costs <cost> for <min> minutes" -ForEach @(\n    @{ min = 30; cost = 0 }\n    @{ min = 31; cost = 1 }\n  ) {\n    Get-HireCost $min | Should -Be $cost\n  }\n}'), code: 'Get-Content hire.Tests.ps1\nInvoke-Pester hire.Tests.ps1 -Output Detailed' },
          { t: 'code', asScript: true, setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE_X) + '\n@script hire.Tests.ps1 > Invoke-Pester .\\hire.Tests.ps1 -Output Detailed', q: 'Test five rides with one `It`.',
            md: '| minutes | cost |\n|---|---|\n| 20 | 0 |\n| 30 | 0 |\n| 31 | 1 |\n| 60 | 1 |\n| 61 | 2 |\n\nThe first is done.', starter: PS5_HEAD + '  It "costs <cost> for <min> minutes" -ForEach @(\n    @{ min = 20; cost = 0 }\n  ) {\n    Get-HireCost $min | Should -Be $cost\n  }\n}',
            must: [[/-foreach|-testcases/i, 'Keep it to one `It`, with a row for each ride in `-ForEach`.']],
            also: [['(Invoke-Pester $HOME\\hire.Tests.ps1 -PassThru -Output None).Result', 'hire.ps1 is right, so every row should pass. Check the row that failed against the table.'], ['(Invoke-Pester $HOME\\hire.Tests.ps1 -PassThru -Output None).TotalCount', 'There should be five tests when it runs: one for each row of the table.'], [PS5_BAD('-le 30', '-lt 30') + PS5_BAD('Ceiling', 'Floor') + PS5_FAILS, 'Those rows wouldn’t notice if the sum rounded the wrong way.'], [PS5_BAD('($Minutes - 30) / 30', '($Minutes - 29) / 30') + PS5_FAILS, 'If 60 minutes cost 2, your tests would still pass. Is there a row for 60, with a cost of 1?'], [PS5_BAD('-le 30', '-lt 30').replace('return 0', 'return 5') + PS5_BAD('return 0', 'return $Minutes - $Minutes % 30') + PS5_FAILS, 'If 30 minutes cost £30, your tests would still pass. Is there a row for 30, with a cost of 0?']],
            nudge: 'Copy the row, once for each ride, and change its two numbers. Each goes on a line of its own.',
            hint: '`@{ min = 30; cost = 0 }`, then `@{ min = 31; cost = 1 }`, and so on, all inside `@( )`.',
            sol: PS5_T3 },
          { t: 'learn', h: 'It’s supposed to fail', oops: true,
            md: 'hire.ps1 now stops with an error if the minutes are less than nothing. That’s worth a test too.\n\nPut the command in curly brackets, and give it to `Should -Throw`. Words after it have to match the message. Without the brackets, the error happens before `Should` gets a look.',
            setup: '@pester\n' + PS5_TEXT('hire.ps1', PS5_HIRE_X), code: '. .\\hire.ps1\n$bad = { Get-HireCost -5 }\n$bad | Should -Throw\n$bad | Should -Throw "*negative*"\nGet-HireCost -5 | Should -Throw' },
          { t: 'choice', q: 'This test passes, and it shouldn’t. What’s wrong with it?', code: 'It "says no to a folder that isn\'t there" {\n  { Get-Sizes C:\\Nowhere } | Should -Throw\n}',
            opts: ['Any error will do, so a spelling mistake passes too', 'It needs to be in a `Describe` before it can fail', 'The curly brackets stop the command from running', '`Should -Throw` only works with commands from Windows'], a: 0,
            why: 'If the function is really called Get-Size, there’s still an error, and the test is happy. Say what the message should be: `Should -Throw "*Nowhere*"`.' },
          { t: 'learn', h: 'Somewhere to make a mess',
            md: 'A function that writes files needs somewhere to write them, and not your Documents.\n\nInside a test, `TestDrive:` is an empty folder made for the purpose. When the `Describe` ends, Pester throws it away. Nothing’s left behind, so every run starts the same.',
            setup: '@pester\n' + PS5_TEXT('log.ps1', PS5_LOG) + '\n' + PS5_TEXT('log.Tests.ps1', PS5_LOGT), code: 'Get-Content log.Tests.ps1\nInvoke-Pester .\\log.Tests.ps1 -Output Detailed\nTest-Path .\\rides.txt' },
          { t: 'code', asScript: true, setup: '@pester\n' + PS5_TEXT('log.ps1', PS5_LOG) + '\n@script log.Tests.ps1 > Invoke-Pester .\\log.Tests.ps1 -Output Detailed', q: 'Test that a second ride goes under the first.',
            md: '`Add-Ride` takes a path, a bike and the minutes. Add a second test:\n\n- It adds two rides to one file.\n- Then the file should have two lines.', starter: PS5_LOGT.replace('TestDrive:\\rides.txt "B07" 25\n    Get-Content TestDrive:\\rides.txt', 'TestDrive:\\one.txt "B07" 25\n    Get-Content TestDrive:\\one.txt'),
            must: [[/add-ride[\s\S]*add-ride[\s\S]*add-ride/i, 'Call `Add-Ride` twice in your new test.']],
            mustNot: [[/add-ride\s+(-path\s+)?["']?(\$home|c:|\.\\)/i, 'That leaves a file on the real PC. Write to `TestDrive:\\`.']],
            also: [['(Invoke-Pester $HOME\\log.Tests.ps1 -PassThru -Output None).Result', 'log.ps1 is right, so both tests should pass. If a file has too many lines, two tests may be using the same one: `TestDrive:` is only emptied when the `Describe` ends.'], [PS5_TEXT('log.ps1', PS5_LOG.replace('Add-Content', 'Set-Content')) + '\n(Invoke-Pester $HOME\\log.Tests.ps1 -PassThru -Output None).FailedCount -gt 0', 'If `Add-Ride` wrote over the first ride, your tests would still pass. Check how many lines there are, with `Should -HaveCount 2`.'], ['Test-Path $HOME\\*rides*', 'Your test left a file on the PC. Use `TestDrive:\\` for it.']],
            nudge: 'Give the second test a file of its own. `Get-Content` gives one item for each line, and `Should` can count them.',
            hint: '`Add-Ride TestDrive:\\two.txt "B07" 25`, and again with another bike. Then `Get-Content TestDrive:\\two.txt | Should -HaveCount 2`.',
            sol: PS5_LOGT.replace('TestDrive:\\rides.txt "B07" 25\n    Get-Content TestDrive:\\rides.txt', 'TestDrive:\\one.txt "B07" 25\n    Get-Content TestDrive:\\one.txt').replace(/\n\}$/, '\n  It "keeps the rides before it" {\n    Add-Ride TestDrive:\\two.txt "B07" 25\n    Add-Ride TestDrive:\\two.txt "B12" 40\n    Get-Content TestDrive:\\two.txt |\n      Should -HaveCount 2\n  }\n}') },
          { t: 'learn', h: 'A stand-in for the website', fig: 'ps-mock',
            md: '`Get-DockCount` asks the town’s site where its bikes are. The number changes all day, and some days the site’s down. A test shouldn’t fail because of that.\n\n`Mock` puts something of yours in a command’s place while the tests run. The function can’t tell, so you know exactly what it should say.',
            setup: '@pester\n' + PS5_TEXT('dock.ps1', PS5_DOCK) + '\n' + PS5_TEXT('dock.Tests.ps1', PS5_DOCKS), code: 'Get-Content dock.ps1\nGet-Content dock.Tests.ps1\nInvoke-Pester dock.Tests.ps1 -Output Detailed' },
          { t: 'choice', q: 'What should this test use a `Mock` for?', code: 'function Send-Reminder {\n  param($Hours)\n  $text = "Back in $($Hours * 60) minutes"\n  Send-MailMessage -Body $text @settings\n}',
            opts: ['`Send-MailMessage`, so that no real email goes out', '`Send-Reminder`, so that its sum is always right', '`$Hours`, so that the test can choose its own number', 'Nothing, because the function only makes some text'], a: 0,
            why: 'Stand in for what reaches outside: websites, email, the clock, anything that deletes. Never for the thing you’re testing, or the test only checks your own stand-in.' },
          { t: 'code', asScript: true, setup: '@pester\n' + PS5_TEXT('dock.ps1', PS5_DOCK) + '\n@script dock.Tests.ps1 > Invoke-Pester .\\dock.Tests.ps1 -Output Detailed', q: 'Add two tests for `Get-DockCount`.',
            md: 'The stand-in has two bikes at Park and one at Mill.\n\n- A dock with no bikes gives 0.\n- One call to `Get-DockCount` asks the site exactly once. `Should -Invoke` counts the calls that a stand-in got:\n\n`Should -Invoke Invoke-RestMethod -Times 1 -Exactly`', starter: PS5_DOCKS,
            must: [[/should\s+-be\s+0\b/i, 'Test a dock that isn’t in the stand-in’s list, and say it `Should -Be 0`.'], [/should\s+-invoke\s+invoke-restmethod/i, 'Count the calls, with `Should -Invoke Invoke-RestMethod -Times 1 -Exactly`.']],
            also: [['(Invoke-Pester $HOME\\dock.Tests.ps1 -PassThru -Output None).Result', 'dock.ps1 is right, so all your tests should pass. `Should -Invoke` only counts the calls in its own `It`, so call `Get-DockCount` there first.'], [PS5_TEXT('dock.ps1', PS5_DOCK.replace('$bikes = Invoke-RestMethod $url', '$bikes = Invoke-RestMethod $url\n  $again = Invoke-RestMethod $url')) + '\n(Invoke-Pester $HOME\\dock.Tests.ps1 -PassThru -Output None).FailedCount -gt 0', 'If the function asked the site twice, your tests would still pass. Without `-Exactly`, `-Times 1` means once or more.'], [PS5_TEXT('dock.ps1', PS5_DOCK.replace(/@\(\$bikes[^\n]*/, '$n = @($bikes | Where-Object dock -eq $Dock).Count\n  if ($n) { $n } else { "None" }')) + '\n(Invoke-Pester $HOME\\dock.Tests.ps1 -PassThru -Output None).FailedCount -gt 0', 'If an empty dock gave “None”, your tests would still pass. Say it `Should -Be 0`.']],
            nudge: 'Two more `It` blocks inside the `Describe`. The second has two lines: call the function, then count.',
            hint: '`It "gives 0 for an empty dock" { Get-DockCount "Station" | Should -Be 0 }`, then one that calls `Get-DockCount "Park"` and has the `Should -Invoke` line under it.',
            sol: PS5_DOCKS.replace(/\n\}$/, '\n  It "gives 0 for an empty dock" {\n    Get-DockCount "Station" | Should -Be 0\n  }\n  It "asks the site once" {\n    Get-DockCount "Park"\n    Should -Invoke Invoke-RestMethod -Times 1 -Exactly\n  }\n}') }
        ]
      },
      {
        id: 'ps17l3', title: 'Build: tests that find a mistake', blurb: 'Somebody’s script works every day but one, and your tests find which', build: true,
        steps: [
          { t: 'learn', h: 'It works. Doesn’t it?',
            md: '`Get-BinMessage` asks the town’s site when a street’s bins go out, and says whether that’s tomorrow. Today’s date can be given to it, which makes it easy to test.\n\nIt’s worked for weeks. There’s a mistake in it all the same, and you’ll find it without waiting for the day it goes wrong.',
            setup: '@policy RemoteSigned\n' + PS5_TEXT('bins.ps1', PS5_BINS_X), code: 'Get-Content bins.ps1\n. .\\bins.ps1\nGet-BinMessage "Mill Lane" "2026-12-09"' },
          { t: 'code', asScript: true, setup: PS5_TEXT('bins.ps1', PS5_BINS_X) + '\n' + PS5_BRUN, q: 'Stage 1. Test two ordinary nights, with a stand-in for the site.',
            md: 'In the `Context`, make a stand-in for `Invoke-RestMethod`. It gives an object whose `next` is `2026-12-10` and whose `colour` is `green`. Then test Mill Lane:\n\n- On 2026-12-09 it should say `Put the green bin out tonight`\n- On 2026-12-07 it should say `No bins tonight`', starter: PS5_BT0 + '  Context "when the site answers" {\n    BeforeAll {\n    }\n  }\n}',
            must: [[/mock\s+(-commandname\s+)?(invoke-restmethod|irm)\b/i, 'Make the stand-in, with `Mock Invoke-RestMethod { … }`.']],
            also: [['(Invoke-Pester $HOME\\bins.Tests.ps1 -PassThru -Output None).Result', 'Both of these nights work, so both tests should pass. The message has to match in full: compare what was expected with what came back.'], ['@web down\n(Invoke-Pester $HOME\\bins.Tests.ps1 -PassThru -Output None).Result', 'With the town’s site down, your tests fail. The stand-in has to be there before the function’s called.'], [PS5_TEXT('bins.ps1', PS5_BINS_X.replace('"No bins tonight"', '"Put the bins out tonight"')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it said to put the bins out every night, your tests would still pass. Test the seventh as well.'], [PS5_TEXT('bins.ps1', PS5_BINS_X.replace('$($bin.colour) bin', 'bin')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it forgot to say which colour, your tests would still pass. Check the whole message, with `Should -Be`.']],
            nudge: 'The stand-in goes in the `BeforeAll`. The date is the function’s second setting, after the street.',
            hint: '`Mock Invoke-RestMethod { [PSCustomObject]@{ next = "2026-12-10"; colour = "green" } }`, then `It "says so the night before" { Get-BinMessage "Mill Lane" "2026-12-09" | Should -Be "Put the green bin out tonight" }`.',
            sol: PS5_BT1 },
          { t: 'code', asScript: true, carry: true, setup: PS5_TEXT('bins.ps1', PS5_BINS_X) + '\n' + PS5_BRUN, q: 'Stage 2. Find the mistake.',
            md: 'Change the two tests into one, with a row for each night. The stand-in goes inside the `It` now, so that each row can choose `next`.\n\n| today | next | it should say |\n|---|---|---|\n| 2026-12-09 | 2026-12-10 | `Put*tonight` |\n| 2026-12-07 | 2026-12-10 | `No bins*` |\n| 2026-12-31 | 2027-01-01 | `Put*tonight` |\n| 2026-12-10 | 2027-01-11 | `No bins*` |\n\nSome rows will fail. That’s what you’re after.', starter: PS5_BT1,
            must: [[/-foreach|-testcases/i, 'Give the `It` a row for each night, with `-ForEach @( … )`.'], [/-belike/i, 'The last column has stars in it, so check with `Should -BeLike`.']],
            also: [[PS5_TEXT('bins.ps1', PS5_BINS) + '\n' + PS5_BFAIL, 'Loop ran your tests on a copy of bins.ps1 with the mistake mended, and at least one still fails. Check your rows against the table.'], ['(Invoke-Pester $HOME\\bins.Tests.ps1 -PassThru -Output None).TotalCount', 'There should be four tests when it runs: one for each row.'], [PS5_BFAIL, 'Two of the four rows should fail with this bins.ps1. Check the last two against the table.'], ['@web down\n' + PS5_BFAIL, 'With the town’s site down, more of your tests fail. Put the stand-in inside the `It`, above the line that calls the function.']],
            nudge: 'Each row has three parts: `today`, `next` and `say`. Inside the `It` they’re variables, and the stand-in can use them too.',
            hint: '`It "on <today>, for <next>, says <say>" -ForEach @( @{ today = "2026-12-09"; next = "2026-12-10"; say = "Put*tonight" } … ) { Mock Invoke-RestMethod { [PSCustomObject]@{ next = $next; colour = "green" } }; Get-BinMessage "Mill Lane" $today | Should -BeLike $say }`',
            sol: PS5_BT2,
            why: 'It only compares the number of the day. On the 31st it looks for the 32nd, so nobody’s told. On the 10th it sees an 11 and says tonight, and the bins aren’t due for a month.' },
          { t: 'learn', h: 'Mended, and proved',
            md: 'The person who wrote it takes one date from the other now, and looks at how many days are left. They’ve also added what to say when the site’s down.\n\nYour tests haven’t changed. They failed before, they pass now, and nobody has to take it on trust.',
            setup: '@pester\n' + PS5_TEXT('bins.ps1', PS5_BINS_D) + '\n' + PS5_TEXT('bins.Tests.ps1', PS5_BT2), code: 'Select-String "Days -eq" bins.ps1\nInvoke-Pester .\\bins.Tests.ps1' },
          { t: 'code', asScript: true, carry: true, setup: PS5_TEXT('bins.ps1', PS5_BINS_D) + '\n' + PS5_BRUN, q: 'Stage 3. Test the day when the site’s down.',
            md: 'Add a second `Context`, where the stand-in throws an error.\n\n- For Mill Lane, it should say `The town\'s site isn\'t answering`\n- It should ask exactly once, about the right street. `-ParameterFilter { $Body.street -eq "Mill Lane" }` makes `Should -Invoke` count only the calls that match.', starter: PS5_BT2,
            must: [[/mock[\s\S]*mock\s+(-commandname\s+)?(invoke-restmethod|irm)\b[\s\S]*\bthrow\b/i, 'In the new `Context`, make a stand-in that fails: `Mock Invoke-RestMethod { throw "No answer" }`.'], [/should\s+-invoke/i, 'Count the calls, with `Should -Invoke Invoke-RestMethod -Times 1 -Exactly`.']],
            also: [['(Invoke-Pester $HOME\\bins.Tests.ps1 -PassThru -Output None).Result', 'bins.ps1 is right now, so everything should pass. Read what was expected, and what came back.'], [PS5_TEXT('bins.ps1', PS5_BINS) + '\n' + PS5_BFAIL + ' -gt 0', 'If the function stopped with an error when the site’s down, your tests would still pass. Check what it says, with `Should -Be`.'], [PS5_TEXT('bins.ps1', PS5_BINS_D.replace('The town\'s site isn\'t answering', 'No bins tonight')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it said `No bins tonight` when the site’s down, somebody would miss their bin, and your tests would still pass. Check the whole message, with `Should -Be`.'], [PS5_TEXT('bins.ps1', PS5_BINS_D.replace('street = $Street', 'street = "High Street"')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it asked about High Street every time, your tests would still pass. Add the `-ParameterFilter`.'], [PS5_TEXT('bins.ps1', PS5_BINS_D.replace('  } catch {', '    $bin = Invoke-RestMethod $url -Body $ask\n  } catch {\n    try { Invoke-RestMethod $url -Body $ask } catch { }')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it asked twice, your tests would still pass. `-Exactly` makes `-Times 1` mean once, and no more.']],
            nudge: 'It has its own `BeforeAll`, with the new stand-in. The second test has two lines: call the function, then count.',
            hint: '`Context "when it doesn\'t" { BeforeAll { Mock Invoke-RestMethod { throw "No answer" } } … }`, with an `It` for the message, and one for `Should -Invoke Invoke-RestMethod -Times 1 -Exactly -ParameterFilter { $Body.street -eq "Mill Lane" }`.',
            sol: PS5_BT3,
            why: 'Six tests, and they take less than a second. From now on, anybody can change bins.ps1 and know straight away whether it still works, on a night in December or any other.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'ps18', title: 'Things of your own',
    lessons: [
      {
        id: 'ps18l1', title: 'A shape for your objects', blurb: 'A class says what every object of its kind has, and holds you to it',
        steps: [
          { t: 'learn', h: 'A new kind of thing', fig: 'ps-class',
            md: '`[PSCustomObject]` is quick, and it takes anything you give it. When a script passes the same kind of object around all day, it’s worth saying once what that kind is.\n\nThat’s a `class`. This one says that a laptop has a name, which is text, and some memory, which is a whole number. `::new()` makes one.',
            code: PS5_LAP + '$pc = [Laptop]::new()\n$pc.Name = "LAP-01"\n$pc.Memory = "16"\n$pc' },
          { t: 'learn', h: 'It holds you to it', oops: true,
            md: 'A number in quotes was fine, because it could be turned into a number. A word can’t be.\n\nYou can fill one in as you make it, from a hash table. There the spelling’s checked too, and the message lists what the names should have been.',
            code: PS5_LAP + '$pc = [Laptop]@{ Name = "LAP-02"; Memory = 8 }\n$pc.Memory = "lots"\n[Laptop]@{ Name = "LAP-03"; Memroy = 8 }' },
          { t: 'choice', q: 'Here’s the same mistake with no class. What happens?', code: '[PSCustomObject]@{\n  Name   = "LAP-03"\n  Memroy = 8\n}',
            opts: ['You get an object with a property called Memroy', 'PowerShell stops, and says there’s no such property', 'You get an object with a name, and nothing else', 'PowerShell mends the spelling, and carries on'], a: 0,
            why: 'And nobody hears about it until a report has an empty Memory column. A class finds it on the line where it was typed.' },
          { t: 'code', show: true, q: 'Write a class for meeting rooms, and make one.',
            md: 'Call it `Room`. It has a `Name`, which is text, and `Seats`, a whole number.\n\nThen make one called Harbour, with 12 seats, and show it.',
            must: [[/class\s+room\b/i, 'Start with `class Room { … }`, and a line inside for each property.'], [/\[room\]\s*(::new|@)|new-object\s+["']?room/i, 'Make the room from your class: `[Room]@{ Name = "Harbour"; Seats = 12 }`.']],
            also: [['$q = [Room]@{ Name = 5; Seats = "8" }; $q.Seats + 1; $q.Name + 1', 'Give each property its type, in square brackets before it: `[string]$Name` and `[int]$Seats`.']],
            nudge: 'Between the class’s curly brackets, each property has a line: its type, then its name with a `$`.',
            hint: '`class Room { [string]$Name` and `[int]$Seats }`, then `[Room]@{ Name = "Harbour"; Seats = 12 }`.',
            sol: 'class Room {\n  [string]$Name\n  [int]$Seats\n}\n[Room]@{ Name = "Harbour"; Seats = 12 }' },
          { t: 'learn', h: 'What it takes to make one',
            md: 'A laptop with no name is no use to anybody. A part with the same name as the class says what has to be given, and what to do with it. It’s called a constructor.\n\n`$this` is the one being made. `Memory` starts at 16 unless somebody changes it.',
            code: 'class Laptop {\n  [string]$Name\n  [int]$Memory = 16\n  Laptop([string]$name) {\n    $this.Name = $name.ToUpper()\n  }\n}\n[Laptop]::new("lap-04")' },
          { t: 'learn', h: 'Leave out $this', oops: true,
            md: 'Inside a class, `$Name` is a plain variable, and `$this.Name` is the laptop’s own name. Mix them up and nothing runs at all: PowerShell reads the whole class first, and tells you what to write instead.',
            code: 'class Laptop {\n  [string]$Name\n  Laptop([string]$name) {\n    $Name = $name.ToUpper()\n  }\n}' },
          { t: 'choice', q: 'With this class, what does `[Laptop]::new()` give you?', code: 'class Laptop {\n  [string]$Name\n  Laptop([string]$name) {\n    $this.Name = $name\n  }\n}',
            opts: ['An error, since the only way to make one needs a name', 'A laptop with an empty name, for you to fill in later', 'A laptop with the same name as the last one you made', 'A question at the prompt, asking what the name should be'], a: 0,
            why: 'Once a class has a constructor of its own, the empty way in is gone, and so is the hash table way. Every laptop in the script is sure to have a name.' },
          { t: 'blank', q: 'Finish the class', code: '___ Printer {\n  [string]$Name\n  [int]$Pages = 0\n  ___([string]$name) {\n    ___.Name = $name\n  }\n}\n[Printer]::new("PRN-02")', gaps: ['class', 'Printer', '$this'], opts: ['class', 'Printer', '$this', 'function', 'new', '$name'],
            why: 'The constructor has the class’s own name, and it’s the only part that never says what it gives back.' },
          { t: 'code', show: true, q: 'Write a class for desks, and make four of them.',
            md: 'A `Desk` is made from its floor and its number: `[Desk]::new(2, 14)`.\n\n- `Name` is the two together, like `2-14`\n- `Free` is true or false, and starts as true\n\nMake desks 1 to 4 on floor 2, and show them.',
            must: [[/class\s+desk\b/i, 'Start with `class Desk { … }`.'], [/\bdesk\s*\(/i, 'Give it a constructor: `Desk([int]$floor, [int]$number) { … }`.']],
            also: [['[Desk]::new(3, 9).Name', '`[Desk]::new(3, 9)` should be called 3-9.'], ['[Desk]::new(3, 9).Free -is [bool]', 'Give `Free` the type `[bool]`, and start it with `= $true`.'], ['([Desk]::new(3, 9) | Get-Member -MemberType Property | Measure-Object).Count', 'A desk should have two properties, `Name` and `Free`. The floor and the number are only needed while it’s being made.']],
            nudge: 'The constructor takes two things and sets one, `$this.Name`. Then `1..4 | ForEach-Object` can make the desks.',
            hint: '`Desk([int]$floor, [int]$number) { $this.Name = "$floor-$number" }`, then `1..4 | ForEach-Object { [Desk]::new(2, $_) }`.',
            sol: 'class Desk {\n  [string]$Name\n  [bool]$Free = $true\n  Desk([int]$floor, [int]$number) {\n    $this.Name = "$floor-$number"\n  }\n}\n1..4 | ForEach-Object { [Desk]::new(2, $_) }' }
        ]
      },
      {
        id: 'ps18l2', title: 'What it can do', blurb: 'Give your objects some work, and words that have to be right',
        steps: [
          { t: 'learn', h: 'It works out its own answer',
            md: 'A class can have functions of its own, called methods. This one says how old a laptop is.\n\nNothing keeps the age, so it can’t be out of date. It’s worked out each time you ask, from `$this`. The brackets are what ask, even when there’s nothing to put in them.',
            code: 'class Laptop {\n  [datetime]$Bought\n  [int] Age() {\n    $days = ((Get-Date) - $this.Bought).Days\n    return [math]::Floor($days / 365)\n  }\n}\n$pc = [Laptop]@{ Bought = "2021-03-02" }\n$pc.Age()' },
          { t: 'learn', h: 'Only what you return', oops: true,
            md: 'A function hands back everything it says. A method hands back only what follows `return`, and everything else it says is thrown away.\n\nYou’ve promised an `[int]`, or a `[string]` here, so PowerShell checks that you give one before it runs anything.',
            code: 'class Laptop {\n  [string]$Name\n  [string] Label() {\n    "Laptop: $($this.Name)"\n  }\n}' },
          { t: 'code', show: true, say: true, q: 'How long until it’s due back?',
            md: 'Give the class a method, `DaysLeft()`, which hands back the whole days from today until `Due`, as a number.\n\nThen show this for the camera, with the number from your method: `CAM-01 is due in 2 days`',
            starter: PS5_LOAN0 + '\n}\n$loan = [Loan]::new("CAM-01", "2026-12-11")\n',
            must: [[/daysleft\s*\(\s*\)\s*\{/i, 'Add the method to the class: `[int] DaysLeft() { … }`.'], [/\.daysleft\(\)/i, 'Ask the loan for the number, with `$loan.DaysLeft()`.']],
            also: [['[Loan]::new("A", "2026-12-25").DaysLeft()', 'For something due on Christmas Day, it should give 16. Take today’s date from `$this.Due`, and leave the time of day out of it, with `(Get-Date).Date`.'], ['[Loan]::new("A", "2026-12-09").DaysLeft() -is [int]', 'It should give a whole number. Say so in front of its name, with `[int]`.']],
            nudge: 'Taking one date from another gives you something with `.Days`. Inside a string, a method needs `$( )` round it.',
            hint: '`[int] DaysLeft() { return ($this.Due - (Get-Date).Date).Days }`, then `"$($loan.Item) is due in $($loan.DaysLeft()) days"`.',
            sol: PS5_LOAN0 + '  [int] DaysLeft() {\n    return ($this.Due - (Get-Date).Date).Days\n  }\n}\n$loan = [Loan]::new("CAM-01", "2026-12-11")\n"$($loan.Item) is due in $($loan.DaysLeft()) days"' },
          { t: 'learn', h: 'A method that changes it',
            md: '`[void]` means that there’s nothing to hand back: the method is there for what it does. This one can take a number, like any function.\n\n`$loan` has changed afterwards. There’s only one of it, and the method worked on that one.',
            code: PS5_LOAN0 + '  [void] Renew([int]$days) {\n    $this.Due = $this.Due.AddDays($days)\n  }\n}\n$loan = [Loan]::new("CAM-01", "2026-12-11")\n$loan.Renew(7)\n$loan' },
          { t: 'fix', show: true, q: 'Renewing it for a week changes nothing. Mend the method.', md: 'It should be due on the 18th afterwards.',
            starter: PS5_LOAN0 + '  [void] Renew([int]$days) {\n    $this.Due.AddDays($days)\n  }\n}\n$loan = [Loan]::new("CAM-01", "2026-12-11")\n$loan.Renew(7)\n$loan',
            also: [['$q = [Loan]::new("A", "2026-12-20"); $q.Renew(3); $q.Due.Day', 'Loop renewed something else for 3 days, and it wasn’t due 3 days later. Use `$days`, and whatever `Due` was before.']],
            nudge: '`AddDays` doesn’t change a date. It hands back a new one, and here nobody takes it.',
            hint: 'Put the new date back in the loan: `$this.Due = $this.Due.AddDays($days)`.',
            sol: PS5_LOAN0 + '  [void] Renew([int]$days) {\n    $this.Due = $this.Due.AddDays($days)\n  }\n}\n$loan = [Loan]::new("CAM-01", "2026-12-11")\n$loan.Renew(7)\n$loan',
            why: 'Dates and text never change in place. `ToUpper()` and `Replace()` are the same: each hands you a new one.' },
          { t: 'learn', h: 'How it looks in a sentence',
            md: 'Put an object of yours inside a string, and you get the name of its class, which helps nobody. Give it a method called `ToString`, and you choose the words.\n\nYou never have to call it. PowerShell does, whenever it needs the object as text.',
            code: 'class Laptop {\n  [string]$Name\n  [string]$For\n  [string] ToString() {\n    return "$($this.Name), for $($this.For)"\n  }\n}\n$pc = [Laptop]@{ Name = "LAP-01"; For = "Jo" }\n"Today I mended $pc"' },
          { t: 'learn', h: 'Only these words will do', oops: true,
            md: 'A laptop is ready, out on loan, or broken. As plain text, somebody will put “on loan”, and somebody else “Lent”.\n\nAn `enum` is a type of your own with a fixed list of values. You give it a word, in any mix of capitals, and get an error for any word that isn’t on the list.',
            code: 'enum State {\n  Ready\n  OnLoan\n  Broken\n}\nclass Laptop {\n  [string]$Name\n  [State]$State = "Ready"\n}\n$pc = [Laptop]@{ Name = "LAP-01" }\n$pc.State = "onloan"\n$pc\n$pc.State = "Lent"' },
          { t: 'code', show: true, say: true, q: 'Write `Lend()`, which won’t lend out a laptop twice.',
            md: '- If the laptop isn’t `Ready`, stop with an error. For one that’s out, say `LAP-01 is OnLoan`\n- Otherwise its state becomes `OnLoan`.\n\nThe lines at the end try it twice.',
            starter: 'enum State {\n  Ready\n  OnLoan\n  Broken\n}\nclass Laptop {\n  [string]$Name\n  [State]$State = "Ready"\n\n}\n$pc = [Laptop]@{ Name = "LAP-01" }\n$pc.Lend()\n"$($pc.Name) is $($pc.State)"\ntry { $pc.Lend() } catch { "No: $_" }',
            must: [[/lend\s*\(\s*\)\s*\{/i, 'Add the method to the class: `[void] Lend() { … }`.'], [/\bthrow\b/i, 'Stop with an error of your own, with `throw`.']],
            also: [['$q = [Laptop]@{ Name = "LAP-02"; State = "Broken" }; try { $q.Lend(); "lent" } catch { "$_" }; $q.State', 'A broken laptop shouldn’t be lent either, and the message should say `LAP-02 is Broken`. Check for anything that isn’t `Ready`.']],
            nudge: 'Check first, and change it after. Everything about the laptop comes from `$this`.',
            hint: '`[void] Lend() { if ($this.State -ne "Ready") { throw "$($this.Name) is $($this.State)" }; $this.State = "OnLoan" }`',
            sol: 'enum State {\n  Ready\n  OnLoan\n  Broken\n}\nclass Laptop {\n  [string]$Name\n  [State]$State = "Ready"\n  [void] Lend() {\n    if ($this.State -ne "Ready") {\n      throw "$($this.Name) is $($this.State)"\n    }\n    $this.State = "OnLoan"\n  }\n}\n$pc = [Laptop]@{ Name = "LAP-01" }\n$pc.Lend()\n"$($pc.Name) is $($pc.State)"\ntry { $pc.Lend() } catch { "No: $_" }' },
          { t: 'choice', q: 'Which of these is worth a class?',
            opts: ['Loans, which are made, renewed and handed back all over a script', 'A report with three columns, made in one place and saved as CSV', 'The five biggest files in a folder, shown once and forgotten', 'Two settings for a script, given to it when somebody starts it'], a: 0,
            why: 'A class pays you back when the same kind of thing turns up again and again, with rules of its own. For the rest, `[PSCustomObject]` and `param` are shorter, and everyone who reads the script knows them.' }
        ]
      },
      {
        id: 'ps18l3', title: 'Build: the lending list', blurb: 'Who’s got what, and is it late? A list that looks after its own rules', build: true,
        steps: [
          { t: 'learn', h: 'What’s out, and when it’s due',
            md: 'The office lends out laptops and cameras. You’ll write loans.ps1, which knows who has what, and how late they are.\n\nThe rules go in a class, `Loan`. In stage 3 it’ll keep the list in a file, so that it’s still there tomorrow.',
            code: '$due = [datetime]"2026-12-16"\n$today = (Get-Date).Date\n($due - $today).Days' },
          { t: 'code', asScript: true, setup: '@script loans.ps1', show: true, say: true, only: true, q: 'Stage 1. Finish the class.',
            md: 'The rest of the script is ready, and works once the class does.\n\n- `[Loan]::new("LAP-03", "Priya", "2026-12-16")` makes one.\n- `DaysLeft()` hands back the whole days from today until it’s due. It’s less than nothing for one that’s late.', starter: PS5_L0,
            must: [[/\bloan\s*\(/i, 'Give the class a constructor: `Loan([string]$item, [string]$who, [datetime]$due) { … }`.'], [/daysleft\s*\(\s*\)\s*\{/i, 'Give the class a method: `[int] DaysLeft() { … }`.']],
            also: [['. $HOME\\loans.ps1 | Out-Null; [Loan]::new("A", "Jo", "2026-12-25").DaysLeft()', 'Loop made a loan due on Christmas Day, and `DaysLeft()` should be 16.'], ['. $HOME\\loans.ps1 | Out-Null; $q = [Loan]::new("A", "Jo", "2026-12-25"); "$($q.Item) $($q.Who)"', 'The constructor should keep the item and who has it, as well as the date.']],
            nudge: 'The constructor takes three things, and puts each in `$this`. The method has one line.',
            hint: '`$this.Item = $item` and the same for the other two. Then `[int] DaysLeft() { return ($this.Due - (Get-Date).Date).Days }`.',
            sol: PS5_L1 },
          { t: 'code', asScript: true, carry: true, setup: '@script loans.ps1', show: true, say: true, only: true, q: 'Stage 2. Words, and a rule about renewing.',
            md: '- As text, a loan says `CAM-01: Aisha, 2 days left`, or `LAP-07: Tom, 3 days late`\n- `Renew(7)` makes it due 7 days later. If it’s late already, it stops with the error `LAP-07 is late, so it can\'t be renewed`\n\nAt the end of the script, renew the first loan for 7 days, then show each one as text.', starter: PS5_L1,
            must: [[/tostring\s*\(\s*\)\s*\{/i, 'Give the class a `ToString()` method, so that a loan can go straight into a string.'], [/\bthrow\b/i, 'Refuse with an error of your own, with `throw`.']],
            also: [['. $HOME\\loans.ps1 | Out-Null; try { $loans[1].Renew(7); "renewed" } catch { "$_" }; $loans[1].DaysLeft()', 'Tom’s laptop is late. Renewing it should stop with the message, and leave the date as it was.'], ['. $HOME\\loans.ps1 | Out-Null; $q = [Loan]::new("A", "Jo", "2026-12-09"); $q.Renew(2); "$q"', 'Something due today isn’t late yet, so it can be renewed. Loop renewed one for 2 days, and it should say `A: Jo, 2 days left`.']],
            nudge: '`ToString()` can ask `$this.DaysLeft()`, and choose its words. `Renew` should ask it too, before it changes anything.',
            hint: '`if ($this.DaysLeft() -lt 0) { throw "$($this.Item) is late, so it can\'t be renewed" }`. For the words, `"$(-$left) days late"` turns the number round. At the end, `$loans[0].Renew(7)`, then `"$loan"` in the loop.',
            sol: PS5_L2 },
          { t: 'learn', h: 'A date that comes back wrong',
            md: 'CSV files are only text. `Export-Csv` writes a date the British way, with the day first. `[datetime]` reads it the American way, so the 9th of December comes back as the 12th of September, with no error.\n\nThe year first can only be read one way. So turn the date into that yourself, on its way to the file.',
            code: '$due = (Get-Date).Date\n[PSCustomObject]@{ Due = $due } |\n  Export-Csv test.csv -NoTypeInformation\n[datetime](Import-Csv test.csv).Due\n$due.ToString("yyyy-MM-dd")' },
          { t: 'code', asScript: true, carry: true, setup: PS5_TEXT('loans.csv', PS5_LCSV) + '\n@script loans.ps1 -Renew LAP-03', show: true, say: true, only: true, q: 'Stage 3. Keep the list in a file.',
            md: 'loans.csv is ready, beside the script, with the columns `Item`, `Who` and `Due`.\n\n- Make the loans from the file, in place of the three in the script.\n- `.\\loans.ps1 -Renew LAP-03` renews that one for 7 days, and saves the file. Its dates should still have the year first.\n- With or without `-Renew`, show each loan as text.', starter: PS5_L2,
            must: [[/^\s*param\s*\(/i, 'Start with `param($Renew)`, above the class.'], [/import-csv/i, 'Read the list, with `Import-Csv "$PSScriptRoot\\loans.csv"`.']],
            also: [['Get-Content $HOME\\loans.csv | ForEach-Object { $_ -replace \'"\' }', 'The file should have the same three columns, with every date like 2026-12-23. Look at it with `Get-Content loans.csv`.'], ['& $HOME\\loans.ps1 | Select-Object -First 1', 'The file was saved, and the next run should show Priya with 14 days left.'], [PS5_TEXT('loans.csv', 'Item,Who,Due\nTAB-02,Omar,2026-12-20') + '\n& $HOME\\loans.ps1; Get-Content $HOME\\loans.csv', 'Without `-Renew`, it should show what’s in the file and leave the file alone.'], ['try { & $HOME\\loans.ps1 -Renew LAP-07 | Out-Null; "renewed" } catch { "$_" }; (Import-Csv $HOME\\loans.csv)[1].Due', 'Tom’s is late, so `-Renew LAP-07` should stop with the message, and the file should stay as it was.']],
            nudge: 'Each row of the file has what the constructor wants. To save, choose the columns with `Select-Object`, with a calculated one for the date.',
            hint: '`Import-Csv $file | ForEach-Object { [Loan]::new($_.Item, $_.Who, $_.Due) }`. To save: `Select-Object Item, Who, @{ Name = "Due"; Expression = { $_.Due.ToString("yyyy-MM-dd") } } | Export-Csv $file -NoTypeInformation`.',
            sol: PS5_L3,
            why: 'The rules live in one place now. Whatever part of a script gets hold of a `Loan`, it can’t renew a late one, or give it a date that isn’t a date.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'ps19', title: 'Make it quick',
    lessons: [
      {
        id: 'ps19l1', title: 'Find the slow part', blurb: 'Measure first, ask for less, and know when to leave it alone',
        steps: [
          { t: 'learn', h: 'Don’t guess',
            md: 'The town hires out bikes, and trips.csv has 2,000 rides in it. `Measure-Command` runs a block and says how long it took.\n\nThis practice PC counts the work instead, so your figures are the same as everybody’s. On a real PC they change from run to run, so time things more than once.',
            setup: '@bikes', code: '(Measure-Command {\n  $trips = Import-Csv trips.csv\n}).TotalSeconds\n(Measure-Command {\n  $trips | Sort-Object minutes\n}).TotalSeconds\n$trips | Select-Object -First 3' },
          { t: 'learn', h: 'Going out is what’s slow',
            md: 'The town’s site has the same rides. Fetching them takes nearly a hundred times as long as reading the file.\n\nIt’s nearly always like this. A website or another PC is slowest by far, then a file, and what a script does with things it already has comes last. People who guess tend to mend the wrong part.',
            setup: '@bikes', code: '$api = "https://api.town.example"\n(Measure-Command {\n  $web = Invoke-RestMethod "$api/trips"\n}).TotalSeconds\n(Measure-Command {\n  $file = Import-Csv trips.csv\n}).TotalSeconds' },
          { t: 'choice', q: 'A script takes 4.4 seconds. You make the sorting twice as fast. How long does it take now?', code: 'Ask the website   4.21\nRead a file       0.05\nSort              0.02\nEverything else   0.12',
            opts: ['About 4.4 seconds, since sorting was hardly any of it', 'About 2.2 seconds, since half of the work has gone', 'About 3.3 seconds, since sorting is one part of four', 'It can’t be known until you’ve timed it a second time'], a: 0,
            why: 'You’ve saved a hundredth of a second. There’s only one line in that list worth your afternoon.' },
          { t: 'learn', h: 'Ask for less',
            md: 'You wanted one day’s rides, and the site sent all eight days’, for you to throw most of them away.\n\nWhoever has the data can usually do the choosing. This site takes a `day` or a `bike`, and sends only those. It’s the same idea as `-Filter` with `Get-ChildItem` and `Get-CimInstance`.',
            setup: PS4_API, code: '$url = "$api/trips"\n$ask = @{ day = "2026-12-08" }\n(Measure-Command {\n  $all = Invoke-RestMethod $url\n  $day = $all | Where-Object day -eq $ask.day\n}).TotalSeconds\n(Measure-Command {\n  $day = Invoke-RestMethod $url -Body $ask\n}).TotalSeconds\n$day.Count' },
          { t: 'code', asScript: true, setup: '@script bike.ps1', show: true, say: true, only: true, q: 'How many rides has bike B07 had? Find out in less than half a second.',
            md: 'It’s right already, and takes over four seconds. Leave the choosing to the site.', starter: '# bike.ps1\n$api = "https://api.town.example"\n$all = Invoke-RestMethod "$api/trips"\n$rides = $all | Where-Object bike -eq "B07"\n"B07 has had $($rides.Count) rides"',
            must: [[/-body\b|\?\s*bike=/i, 'Tell the site which bike you want, with `-Body @{ bike = "B07" }`.']],
            also: [[PS5_SEC('bike.ps1', 0.5), 'It still takes more than half a second. Is it asking for all the rides as well?']],
            nudge: 'The hash table goes to `-Body`, as it did for the bins. The site’s word for it is `bike`.',
            hint: '`$rides = Invoke-RestMethod "$api/trips" -Body @{ bike = "B07" }`. Then there’s nothing left for `Where-Object` to do.',
            sol: '# bike.ps1\n$api = "https://api.town.example"\n$ask = @{ bike = "B07" }\n$rides = Invoke-RestMethod "$api/trips" -Body $ask\n"B07 has had $($rides.Count) rides"' },
          { t: 'learn', h: 'Filter first, then sort',
            md: 'Every part of a pipeline works on whatever gets that far. So send as little as you can down it, as early as you can.\n\nThese give the same answer. The first sorts 2,000 rides, and keeps the few that B07 had. The second only sorts the few.',
            setup: '@bikes', code: '$trips = Import-Csv trips.csv\n(Measure-Command {\n  $trips | Sort-Object minutes |\n    Where-Object bike -eq "B07"\n}).TotalSeconds\n(Measure-Command {\n  $trips | Where-Object bike -eq "B07" |\n    Sort-Object minutes\n}).TotalSeconds' },
          { t: 'order', q: 'B07’s three longest rides. Put these in the order that does the least work',
            lines: ['Import-Csv trips.csv |', '  Where-Object bike -eq "B07" |', '  Sort-Object { [int]$_.minutes } |', '  Select-Object -Last 3'],
            why: 'The cheap test that throws away the most goes first. A CSV’s numbers are text, so without `[int]`, 9 would sort above 41.' },
          { t: 'fix', asScript: true, setup: '@script days.ps1', show: true, say: true, only: true, q: 'This takes 35 seconds. Make it take less than five.',
            md: 'Its answers are right. Only when it asks is wrong.', starter: PS5_DAYS,
            also: [[PS5_SEC('days.ps1', 5), 'It still takes five seconds or more. Count how many times the site is asked, and how much it sends each time.']],
            nudge: 'Every time round the loop, it asks for the same 2,000 rides.',
            hint: 'Move the line with `Invoke-RestMethod` above the `foreach`. It only has to run once.',
            sol: PS5_DAYS.replace('  $trips = Invoke-RestMethod "$api/trips"\n', '').replace('foreach ($n', '$trips = Invoke-RestMethod "$api/trips"\nforeach ($n'),
            why: 'Asking for one day at a time, inside the loop, takes nearly six seconds, since it goes to the site eight times. When you need all of it anyway, ask once.' },
          { t: 'choice', q: 'Which of these is worth making faster?',
            opts: ['A login script that 40 people wait a minute for each morning', 'A backup that takes 20 minutes at 3 in the morning, on its own', 'A tidying script that takes a minute, and will only run once', 'A weekly report that somebody starts, and has in two seconds'], a: 0,
            why: 'Quick code is often harder to read, and somebody has to look after it. Spend the effort where people are waiting, and leave the rest plain.' }
        ]
      },
      {
        id: 'ps19l2', title: 'Lists and look-ups', blurb: 'Two habits that turn seconds into nothing',
        steps: [
          { t: 'learn', h: 'What += really does', fig: 'ps-grow',
            md: 'An array can’t grow. So `+=` makes a new one, a place longer, copies everything into it, and throws the old one away. Then it does that again for the next.\n\nFor ten things you’d never know. For 10,000, that’s 50 million copies.',
            code: '$numbers = 1..10000\n(Measure-Command {\n  $list = @()\n  foreach ($n in $numbers) {\n    $list += $n * 2\n  }\n}).TotalSeconds' },
          { t: 'learn', h: 'Let the loop hand them over',
            md: 'A `foreach` can go on the right of an `=`. Whatever the loop says is gathered up, and made into an array once, at the end.\n\nIt’s shorter, and more than 50 times as fast. If there might be only one thing, or none, put `@( )` round the whole loop, so that it’s still a list.',
            code: '$numbers = 1..10000\n(Measure-Command {\n  $list = foreach ($n in $numbers) {\n    $n * 2\n  }\n}).TotalSeconds\n$list.Count' },
          { t: 'code', asScript: true, setup: '@bikes\n@script hours.ps1', show: true, q: 'Get rid of the `+=`.',
            md: 'hours.ps1 shows the three longest rides, in hours. Keep its answer as it is.', starter: PS5_HOURS,
            must: [[/\$rides\s*=\s*@?\(?\s*(foreach|\$trips\s*\|)/i, 'Put the loop itself after the `=`: `$rides = foreach ($t in $trips) { … }`.']],
            mustNot: [[/\+=/, 'There’s still a `+=`. Inside the loop, just say the object, and the `=` in front of the loop collects it.']],
            nudge: 'The object is all the loop has to say. The line that made an empty list has nothing to do any more.',
            hint: '`$rides = foreach ($t in $trips) { [PSCustomObject]@{ … } }`',
            sol: PS5_HOURS.replace('$rides = @()\nforeach', '$rides = foreach').replace('$rides += [', '[') },
          { t: 'learn', h: 'A list that can grow',
            md: 'A loop that fills two lists can’t hand both over. For that, .NET has a `List`, which leaves room for more. `.Add()` puts something on the end, with no copying.\n\n`[int]` is what goes in it. The first line saves writing out `System.Collections.Generic.List`. In a script, it has to come before everything but comments.',
            code: 'using namespace System.Collections.Generic\n$short = [List[int]]::new()\n$long = [List[int]]::new()\nforeach ($m in 12, 48, 7, 55) {\n  if ($m -le 30) {\n    $short.Add($m)\n  } else {\n    $long.Add($m)\n  }\n}\n"Free: $short"\n"Paid: $long"' },
          { t: 'learn', h: 'Old habits', oops: true,
            md: 'Use `+=` on a `List`, and it makes a new array, just as it always does. Your `List` is gone, and nothing says so until the next `.Add()`.\n\nPick one way and keep to it: `.Add()` for a `List`.',
            code: 'using namespace System.Collections.Generic\n$list = [List[string]]::new()\n$list.Add("B01")\n$list += "B02"\n$list.GetType().Name\n$list.Add("B03")' },
          { t: 'learn', h: 'Look it up',
            md: 'Which model was each ride on? The first way reads through all 40 bikes, for each of 2,000 rides. That’s 80,000 looks.\n\nThe second puts the bikes in a hash table once. From then on it goes straight to the right one, however many there are.',
            setup: '@bikes', code: '$bikes = Import-Csv bikes.csv\n$trips = Import-Csv trips.csv\n(Measure-Command {\n  $a = foreach ($t in $trips) {\n    $b = $bikes | Where-Object id -eq $t.bike\n    $b.model\n  }\n}).TotalSeconds\n(Measure-Command {\n  $model = @{}\n  foreach ($b in $bikes) {\n    $model[$b.id] = $b.model\n  }\n  $a = foreach ($t in $trips) {\n    $model[$t.bike]\n  }\n}).TotalSeconds' },
          { t: 'blank', q: 'Finish the look-up: a person’s phone number, from their name', code: '$phone = ___\nforeach ($p in $people) {\n  $phone[$p.___] = $p.number\n}\n$phone[___]', gaps: ['@{}', 'name', '"Priya"'], opts: ['@{}', 'name', '"Priya"', '@()', 'number', '$people'],
            why: 'What you’ll look up by goes in the brackets, and what you want back goes after the `=`. If two people have the same name, the last one wins.' },
          { t: 'code', asScript: true, setup: '@bikes\n@script docks.ps1', show: true, q: 'Which dock’s bikes are ridden most? Find out in less than a fifth of a second.',
            md: 'docks.ps1 counts the rides on bikes from each dock. It’s right, and it takes over half a second. Look the docks up instead.', starter: PS5_DOCKS1,
            must: [[/@\{|-ashashtable/i, 'Make a hash table first, with each bike’s `id` and its `dock`.']],
            also: [[PS5_SEC('docks.ps1', 0.2), 'It’s still slow. There should be no `Where-Object` inside the loop: go straight to `$dock[$t.bike]`.']],
            nudge: 'Before the loop, put every bike in a hash table. Inside it, there’s only one thing to say.',
            hint: '`$dock = @{}`, then `foreach ($b in $bikes) { $dock[$b.id] = $b.dock }`. The loop is `$from = foreach ($t in $trips) { $dock[$t.bike] }`.',
            sol: PS5_DOCKS1.replace('$from = foreach', '$dock = @{}\nforeach ($b in $bikes) { $dock[$b.id] = $b.dock }\n$from = foreach').replace('  $b = $bikes | Where-Object id -eq $t.bike\n  $b.dock\n', '  $dock[$t.bike]\n') },
          { t: 'spot', q: 'One line makes this take two minutes. Which?', code: '$names = Get-Content names.txt\n$found = foreach ($name in $names) {\n  $staff = Import-Csv staff.csv\n  $who = $staff | Where-Object name -eq $name\n  $who.email\n}\n$found | Set-Content emails.txt', a: 3,
            why: 'The same file is read again for every name. Move it above the loop. After that you could look the names up, though for a few hundred people you may never notice.' }
        ]
      },
      {
        id: 'ps19l3', title: 'Build: seven minutes to one second', blurb: 'A report that’s right, and that nobody has the patience for', build: true,
        steps: [
          { t: 'learn', h: 'Right, and very slow',
            md: 'The bike hire’s report says how many minutes each model of bike was ridden for. It’s been right every week, and it takes nearly seven minutes.\n\n`Out-Host` puts the report on the screen while it’s being timed. Read the script before you change anything: where does it go to the site, and how often?',
            setup: '@policy RemoteSigned\n' + PS5_TEXT('report.ps1', PS5_R0), code: 'Get-Content report.ps1\n(Measure-Command {\n  .\\report.ps1 | Out-Host\n}).TotalSeconds' },
          { t: 'code', asScript: true, setup: '@script report.ps1', show: true, q: 'Stage 1. Ask about the bikes once.',
            md: 'It asks the site about one bike, 2,000 times, and there are only 40 bikes. `$api/bikes` sends all of them, each with its `id` and `model`.\n\nGet it under 10 seconds, with the same answer.', starter: PS5_R0,
            must: [[/\/bikes["'\s]/i, 'Ask for all the bikes at once: `Invoke-RestMethod "$api/bikes"`.']],
            also: [[PS5_SEC('report.ps1', 10), 'It still takes 10 seconds or more. Nothing inside the loop should go to the site.']],
            nudge: 'Fetch the bikes above the loop. Inside it, find the right one in what you’ve already got.',
            hint: '`$bikes = Invoke-RestMethod "$api/bikes"` above the loop, and `$bike = $bikes | Where-Object id -eq $t.bike` in it.',
            sol: PS5_R1,
            why: 'From 404 seconds to 5, by moving one line. It’s often like that: one thing in the wrong place, and the rest hardly matters.' },
          { t: 'code', asScript: true, carry: true, setup: '@script report.ps1', show: true, q: 'Stage 2. Tidy the loop.',
            md: '- Look each bike’s model up in a hash table.\n- Let the loop hand over its objects, with no `+=`.\n\nThe site takes 4.5 seconds of it, so aim for less than 4.8 in all.', starter: PS5_R1,
            must: [[/\$rides\s*=\s*@?\(?\s*(foreach|\$trips\s*\|)|\.add\(/i, 'Put the loop itself after the `=`: `$rides = foreach ($t in $trips) { … }`.']],
            mustNot: [[/\$rides\s*\+=/i, 'There’s still a `+=`, which copies the whole list for every ride.']],
            also: [[PS5_SEC('report.ps1', 4.8), 'It’s still 4.8 seconds or more. Is `Where-Object` still going through all the bikes for each ride?']],
            nudge: 'The hash table is made once, above the loop. After that, the loop has only one thing in it: the object.',
            hint: '`$model = @{}`, `foreach ($b in $bikes) { $model[$b.id] = $b.model }`, then `$rides = foreach ($t in $trips) { [PSCustomObject]@{ Model = $model[$t.bike]; Minutes = $t.minutes } }`.',
            sol: PS5_R2 },
          { t: 'learn', h: 'Quick, and still right?',
            md: 'A fast wrong answer is worse than a slow right one. So keep the old script until you’ve put the two side by side.\n\n`Compare-Object` shows what’s different. Here it shows nothing at all, which is what you want.',
            setup: '@policy RemoteSigned\n' + PS5_TEXT('old.ps1', PS5_R0) + '\n' + PS5_TEXT('report.ps1', PS5_R2), code: '$old = .\\old.ps1\n$new = .\\report.ps1\n$same = "Model", "Trips", "Minutes"\nCompare-Object $old $new -Property $same\n$new' },
          { t: 'code', asScript: true, carry: true, setup: '@script report.ps1 -Day 2026-12-08', show: true, q: 'Stage 3. One day at a time.',
            md: 'What’s left is waiting for eight days of rides. Most mornings, people only want yesterday’s.\n\n- `.\\report.ps1 -Day 2026-12-08` reports on that day, in less than 1.3 seconds.\n- With no `-Day`, it reports on everything, as before.', starter: PS5_R2,
            must: [[/^\s*(\[cmdletbinding\(\)\]\s*)?param\s*\(/i, 'Start with `param($Day)`, above everything but comments.']],
            also: [['(Measure-Command { & $HOME\\report.ps1 -Day 2026-12-08 }).TotalSeconds -lt 1.3', 'It’s right, and it takes too long. Have the site do the choosing: give it the `day`, with `-Body`.'], ['& $HOME\\report.ps1 | Format-Table', 'With no `-Day`, it should report on all eight days, as it did before.'], ['& $HOME\\report.ps1 -Day 2026-12-03 | Format-Table', 'Loop asked for the 3rd of December, and got the wrong rides. Use `$Day`.']],
            nudge: 'Start with an empty hash table of questions, and only put the day in if there is one.',
            hint: '`$ask = @{}`, then `if ($Day) { $ask.day = $Day }`, then `Invoke-RestMethod "$api/trips" -Body $ask`.',
            sol: PS5_R3,
            why: '404 seconds, then 5, then 4.6, then 1. The biggest saving came first, because you looked for it first. And you can prove that the answer hasn’t changed.' }
        ]
      }
    ]
  },
  /* ───────── UNIT 20 ───────── */
  {
    id: 'ps20', title: 'Ready to share', blurb: 'Advice, a signature, and a place for other people to get it',
    lessons: [
      {
        id: 'ps20l1', title: 'A second opinion', blurb: 'PSScriptAnalyzer reads your script, and says what it would change',
        steps: [
          { t: 'learn', h: 'It’s read all the rules',
            md: 'Tests tell you whether a script works. **PSScriptAnalyzer** tells you what somebody else would have trouble with. It’s Microsoft’s, and it reads your script without running it.\n\nInstall it once: `Install-Module PSScriptAnalyzer -Scope CurrentUser`. Then give `Invoke-ScriptAnalyzer` a file. Each thing it finds has a line number, the name of a rule, and a message.',
            setup: '@analyzer\n' + PS5_TEXT('sweep.ps1', PS5_SWEEP), code: 'Get-Content sweep.ps1\nInvoke-ScriptAnalyzer .\\sweep.ps1 |\n  Format-List Line, RuleName, Message' },
          { t: 'choice', q: 'That script deletes files. Did checking it delete any?',
            opts: ['No: it reads the script, and runs none of it', 'No: it runs the script, with `-WhatIf` turned on', 'Yes, but only the empty ones in this folder', 'Yes, unless you check it in a folder with nothing in it'], a: 0,
            why: 'So it’s a good first look at a script somebody’s sent you, too. A test is different: Pester does run your code.' },
          { t: 'learn', h: 'Rules worth knowing',
            md: '- An **alias** such as `gci` saves typing at the prompt. In a script, it’s one more thing for a reader to know.\n- A variable that’s **assigned but never used** is often left over. It can also be a spelling mistake somewhere else, as it is here.\n- A function’s name should be an approved verb, a dash, and a singular noun.\n- An **empty catch** hides every error, including the ones you’d want to hear about.',
            setup: '@analyzer\n' + PS5_TEXT('count.ps1', '# count.ps1\n$total = (Get-ChildItem -File).Count\n"There are $totl files here"'), code: 'Get-Content count.ps1\n.\\count.ps1\nInvoke-ScriptAnalyzer .\\count.ps1 |\n  Format-List Line, Message' },
          { t: 'spot', q: 'It says the variable `failed` is assigned but never used. Which line needs mending?', code: '$failed = @()\nforeach ($pc in $pcs) {\n  if (-not (Test-Connection $pc -Quiet)) {\n    $faild += $pc\n  }\n}', a: 4,
            why: '`$faild` is a different variable, so `$failed` stays empty, and the script says that every PC answered. PowerShell itself never complains.' },
          { t: 'learn', h: '`$null` goes on the left',
            md: 'One rule looks fussy, and isn’t: `$null` should be on the left of a comparison.\n\nWith a list on its left, `-eq` doesn’t say True or False. It hands back the items that match. Two empty replies out of three match, so the first `if` thinks nobody replied. The second one is right.',
            code: '$replies = "yes", $null, $null\nif ($replies -eq $null) { "No replies" }\nif ($null -eq $replies) { "Not this time" }' },
          { t: 'code', asScript: true, setup: '@files\n@analyzer\n@script phones.ps1 > .\\phones.ps1; Invoke-ScriptAnalyzer .\\phones.ps1 | Select-Object Line, RuleName', show: true, q: 'Mend all four things it finds.',
            md: '`phones.ps1` lists the office’s phone numbers, and it works. Run it as it is, to see the advice underneath. Then change the script until there’s no advice left, and the list is just the same.', starter: PS5_PHONES,
            also: [['@(Invoke-ScriptAnalyzer $HOME\\phones.ps1 -Severity Warning, Error).Count -eq 0', 'The list is right, and there’s still some advice. Run it, and look at the line numbers.']],
            nudge: 'Two of them are aliases: write out the whole names. One’s a variable that nothing uses.',
            hint: '`ipcsv` is `Import-Csv`, `echo` is `Write-Output`, and `$null -ne $p.Extension` puts `$null` first. `$count` can go.',
            sol: '# phones.ps1\n$team = Import-Csv Downloads\\team-list.csv\nforeach ($p in $team) {\n  if ($null -ne $p.Extension) {\n    Write-Output "$($p.Name): $($p.Extension)"\n  }\n}',
            why: 'It does exactly what it did before. It’s the next person to open it who’ll notice, and that may be you.' },
          { t: 'learn', h: 'When you don’t agree',
            md: 'It gives general advice, and you know your script. `Write-Host` is the wrong way to hand over results. For a menu in colour, it’s just right.\n\nTo skip a rule once, use `-ExcludeRule`. To settle it for good, say so in the script, above `param()`: the rule’s name, an empty text, and your reason. The next person sees that you’d thought about it.',
            setup: '@analyzer\n' + PS5_TEXT('menu.ps1', PS5_MENU), code: 'Get-Content menu.ps1\n$found = Invoke-ScriptAnalyzer .\\menu.ps1\n"Advice: $(@($found).Count)"' },
          { t: 'blank', q: 'Turn off one rule for this script, and say why', code: '[Diagnostics.CodeAnalysis.SuppressMessageAttribute(\n  \'___\', \'\',\n  ___ = \'It asks a person questions\')]\n___()', gaps: ['PSAvoidUsingWriteHost', 'Justification', 'param'], opts: ['PSAvoidUsingWriteHost', 'Justification', 'param', 'Write-Host', 'ExcludeRule', 'function'],
            why: 'It’s the rule’s name that goes in, not the command’s. And it has to have a `param()` to stand on, even an empty one.' },
          { t: 'code', setup: '@analyzer\nNew-Item -ItemType Directory Scripts | Out-Null\n' + PS5_TEXT('Scripts\\sweep.ps1', PS5_SWEEP) + '\n' + PS5_TEXT('Scripts\\phones.ps1', PS5_PHONES) + '\n' + PS5_TEXT('Scripts\\greet.ps1', '# greet.ps1\ntry { gc $HOME\\greeting.txt } catch { }'), show: true, q: 'Which rules come up most in a whole folder?',
            md: 'Give `Invoke-ScriptAnalyzer` the `Scripts` folder, and count what it finds: one line for each `RuleName`, with the commonest first. Show only the `Count` and the `Name`.', starter: '',
            must: [[/group/i, '`Group-Object RuleName` counts how many there are of each.']],
            nudge: 'Check the folder, group what comes out, sort the groups by `Count` with the biggest first, then pick two properties.',
            hint: '`Invoke-ScriptAnalyzer Scripts | Group-Object RuleName | Sort-Object Count -Descending | Select-Object Count, Name`',
            sol: 'Invoke-ScriptAnalyzer Scripts | Group-Object RuleName | Sort-Object Count -Descending | Select-Object Count, Name' },
          { t: 'choice', q: 'It has nothing to say about your script. What do you know?',
            opts: ['The script keeps to its rules, and might still be wrong', 'The script does what it’s meant to do', 'The script is safe for anybody to run', 'The script has been tested by Microsoft'], a: 0,
            why: 'A script that deletes the wrong folder can be beautifully written. Advice and tests find different mistakes, so use both.' }
        ]
      },
      {
        id: 'ps20l2', title: 'Signed by you', blurb: 'Prove who wrote a script, and that nobody’s changed it since',
        steps: [
          { t: 'learn', h: 'Who wrote this?', fig: 'ps-sign',
            md: 'A script is only text. Anybody who can open it can add a line, and it looks just the same from outside.\n\nA **signature** answers two questions: who signed this, and has a single letter changed since? `Get-AuthenticodeSignature` checks one. It works on programs as well as scripts.',
            setup: '@files', code: '$file = "Downloads\\old-setup.exe"\nGet-AuthenticodeSignature $file |\n  Format-List Status, StatusMessage' },
          { t: 'choice', q: 'A script has a valid signature from somebody you’ve never heard of. What does that tell you?',
            opts: ['Who signed it, and that it hasn’t changed since', 'That it’s been checked, and is safe to run', 'That Microsoft knows who they are, and trusts them', 'That it came from a website with a padlock'], a: 0,
            why: 'It’s still up to you whether you trust that person. A signature only proves that it’s really from them.' },
          { t: 'learn', h: 'Signing one',
            md: 'You sign with a **certificate** that’s allowed to sign code. PowerShell keeps yours on a drive of its own, `Cert:`. At work, IT gives you one: Sam’s came from the office, and the office’s PCs trust it.\n\nYou can make your own with `New-SelfSignedCertificate`, to practise with. No other PC will trust it.\n\nThe signature goes at the end of the file, as comments. A real one is much longer than this.',
            setup: '@policy RemoteSigned\n' + PS5_TEXT('sweep.ps1', PS5_SWEEP), code: '$my = "Cert:\\CurrentUser\\My"\n$cert = Get-ChildItem $my -CodeSigningCert\n$cert.Subject\n$sign = @{ Certificate = $cert }\nSet-AuthenticodeSignature .\\sweep.ps1 @sign |\n  Select-Object Status, Path\nGet-Content sweep.ps1' },
          { t: 'choice', q: 'The script is signed. Then somebody adds a line to it. What does the last line show?', code: '$cert = Get-ChildItem Cert:\\CurrentUser\\My\n$s = Set-AuthenticodeSignature .\\sweep.ps1 $cert\n"$($s.Status)"\nAdd-Content sweep.ps1 "# Just a comment"\n(Get-AuthenticodeSignature .\\sweep.ps1).Status',
            opts: ['HashMismatch', 'Valid', 'NotSigned', 'UnknownError'], a: 0,
            why: 'The signature holds a hash of the script, as it was. One more line makes a different hash, even if it’s only a comment, and the two don’t match.' },
          { t: 'code', setup: PS5_SCRIPTS, q: 'Sign every script in the `Scripts` folder.',
            md: 'Get your certificate into a variable first. Then send the files down the pipe to `Set-AuthenticodeSignature`.', starter: '',
            nudge: '`Set-AuthenticodeSignature` takes files from the pipe, as long as you give it `-Certificate`.',
            hint: '`$cert = Get-ChildItem Cert:\\CurrentUser\\My -CodeSigningCert`, then `Get-ChildItem Scripts\\*.ps1 | Set-AuthenticodeSignature -Certificate $cert`',
            sol: '$cert = Get-ChildItem Cert:\\CurrentUser\\My -CodeSigningCert\nGet-ChildItem Scripts\\*.ps1 | Set-AuthenticodeSignature -Certificate $cert' },
          { t: 'learn', h: 'PCs that insist', oops: true,
            md: '`RemoteSigned` only asks about scripts that were downloaded. With `AllSigned`, every script needs a signature this PC trusts, even one you’ve just typed. It’s for PCs where nothing should run that hasn’t been through somebody’s hands.\n\nA certificate runs out after a year or two. Sign with `-TimestampServer` and the address of one, and scripts signed before then carry on working.',
            setup: PS5_SCRIPTS + '\nSet-AuthenticodeSignature Scripts\\greet.ps1 -Certificate ' + PS5_CERT + ' | Out-Null', code: 'Set-ExecutionPolicy AllSigned -Scope Process -Force\n.\\Scripts\\greet.ps1\n.\\Scripts\\backup.ps1' },
          { t: 'code', asScript: true, setup: PS5_SIGNED + '\n@script check.ps1 Scripts', show: true, q: 'Write `check.ps1`, which finds the scripts nobody should trust.',
            md: 'It’s given a folder. For each `.ps1` file in it whose signature isn’t `Valid`, hand back an object with:\n\n- `Script`, the file’s name without its folder\n- `Status`, what’s wrong with its signature', starter: '# check.ps1\nparam($Folder)\n',
            must: [[/get-authenticodesignature/i, '`Get-AuthenticodeSignature` checks a file. It takes files from the pipe.']],
            also: [['& $HOME\\check.ps1 C:\\Users\\Sam\\Scripts | Format-Table', 'Loop gave it the whole path of the folder, and got a different answer. Use `$Folder`.']],
            nudge: 'Files, then signatures, then only those that aren’t `Valid`, then an object for each. What comes out of `Get-AuthenticodeSignature` has a `Path` and a `Status`.',
            hint: '`Get-ChildItem "$Folder\\*.ps1" | Get-AuthenticodeSignature | Where-Object Status -ne "Valid"`, and `Split-Path $_.Path -Leaf` for the name.',
            sol: PS5_CHECK,
            why: 'Look at the end of `sweep.ps1`: somebody’s added a line that deletes the backups. From the outside, nothing showed.' },
          { t: 'order', q: 'You’ve found a spelling mistake in a script that’s already signed. Put these in order',
            lines: ['Mend the spelling', 'Run the tests', 'Sign it again', 'Copy it to where people get it'],
            why: 'Any change breaks the signature, so signing is the last thing you do to a file.' }
        ]
      },
      {
        id: 'ps20l3', title: 'Build: release the toolbox', blurb: 'One command that tests it, signs it, and puts it where everybody can get it', build: true,
        steps: [
          { t: 'learn', h: 'Everything, every time',
            md: '`SamTools` has two commands that the whole office could use. It has tests, and a manifest that says it’s version 1.0.0.\n\nGetting it to people takes six or seven steps, and the day you’re in a hurry is the day you’ll miss one. So write them down as a script: `.\\release.ps1 1.1.0` does all of it, or stops and says why not.',
            setup: PS5_KIT, code: 'Get-ChildItem SamTools | Select-Object Name\n$psd = "SamTools\\SamTools.psd1"\n(Test-ModuleManifest $psd).Version.ToString()\nInvoke-Pester .\\SamTools.Tests.ps1' },
          { t: 'code', asScript: true, setup: PS5_KRUN, show: true, q: 'Stage 1. Stop if anything’s wrong.',
            md: '- Run the tests with `-PassThru` and `-Output None`. If any failed, `throw`.\n- Ask PSScriptAnalyzer about `$module`, for anything that’s a `Warning` or an `Error`. If there’s any advice, `throw`.\n- If you get past both, say: Tests and advice: all clear', starter: PS5_K0,
            must: [[/-passthru/i, '`Invoke-Pester` only hands back its results if you add `-PassThru`.'], [/\bthrow\b/i, 'Use `throw`: it stops the script, and anything that called it.']],
            also: [['@pester\n' + PS5_KBAD + PS5_KTRY, 'Loop put a mistake in the module, so that a test failed, and the script carried on. Look at `FailedCount`.'], ['@pester\n' + PS5_KRUDE + PS5_KTRY, 'Loop put an alias in the module, and the script carried on. Is anything done with what `Invoke-ScriptAnalyzer` hands back?']],
            nudge: 'Two checks, one after the other. Each puts what it finds in a variable, and then an `if` decides whether to `throw`.',
            hint: '`$run = Invoke-Pester $tests -PassThru -Output None`, then `if ($run.FailedCount -gt 0) { throw "…" }`. Then `$advice = Invoke-ScriptAnalyzer $module -Severity Warning, Error`, and `if ($advice) { throw "…" }`.',
            sol: PS5_K1 },
          { t: 'choice', q: 'Next come the new version number and the signatures. Which goes first?',
            opts: ['The version, because changing the manifest breaks its signature', 'The signatures, because an unsigned module can’t have a version', 'The signatures, because only a signed file can be changed', 'It doesn’t matter, because they’re in different files'], a: 0,
            why: 'The version’s kept in `SamTools.psd1`, and that file gets signed too. `Update-ModuleManifest` writes it again from the top, signature and all.' },
          { t: 'code', asScript: true, carry: true, setup: PS5_KRUN, show: true, q: 'Stage 2. The new version, then the signatures.',
            md: '- Put `$Version` in the manifest, `SamTools.psd1`, with `Update-ModuleManifest`.\n- Sign both of the files in `$module` with your certificate.\n- For each one, say its name and the status, like this: `SamTools.psm1: Valid`', starter: PS5_K1,
            must: [[/update-modulemanifest/i, '`Update-ModuleManifest`, with a path and `-ModuleVersion`, changes the version.']],
            nudge: '`Set-AuthenticodeSignature` hands back an object for each file, with its `Path` and its `Status`. That’s what to show.',
            hint: '`Update-ModuleManifest "$module\\SamTools.psd1" -ModuleVersion $Version`, then `Get-ChildItem $module | Set-AuthenticodeSignature -Certificate $cert | ForEach-Object { "$(Split-Path $_.Path -Leaf): $($_.Status)" }`.',
            sol: PS5_K2 },
          { t: 'learn', h: 'A shelf for the office',
            md: '`Install-Module` gets modules from a **repository**. The Gallery is one, and the whole world can see what’s on it. A shared folder can be another, for the office alone.\n\nEach person registers it once. After that, `Install-Module SamTools -Repository Office` gets it, and `Update-Module` gets the next one.\n\n`Publish-Module` packs a module up and puts it there. A version can only go on the shelf once. The first time, it may ask to fetch NuGet, which does the packing.',
            setup: '@shelf', code: '$shelf = @{\n  Name = "Office"\n  SourceLocation = "\\\\files\\Shared\\Modules"\n  InstallationPolicy = "Trusted"\n}\nRegister-PSRepository @shelf\nGet-PSRepository' },
          { t: 'code', asScript: true, carry: true, setup: PS5_KRUN, show: true, q: 'Stage 3. Put it on the shelf.',
            md: 'The `Office` repository is registered on Sam’s PC already.\n\n- Publish the module there.\n- Finish with: SamTools 1.1.0 is on the shelf', starter: PS5_K2,
            must: [[/publish-module/i, '`Publish-Module`, with `-Path` and `-Repository`, packs it up and puts it there.']],
            also: [['@pester\n@text C:\\Users\\Sam\\x.txt | x\n(Find-Module SamTools -Repository Office).Version.ToString()', 'The version on the shelf should be the one the script was given.'], ['Install-Module SamTools -Repository Office -Scope CurrentUser; (Get-ChildItem Documents\\WindowsPowerShell\\Modules\\SamTools -Recurse -File | Get-AuthenticodeSignature).Status', 'Loop installed it from the shelf, and its signatures weren’t right. Sign first, and publish what you signed.']],
            nudge: 'Two lines. The first needs to know what to publish, and where to.',
            hint: '`Publish-Module -Path $module -Repository Office`, then `"SamTools $Version is on the shelf"`.',
            sol: PS5_K3,
            why: 'That completes Level 5, and the PowerShell course. You started by typing `Get-Date`. Now you can write a tool, prove that it works, make it quick, sign your name to it, and hand it to people who’ll never need to know how it’s done. The next time you do a job by hand for the third time, you’ll know what to do about it.' }
        ]
      }
    ]
  }
);
