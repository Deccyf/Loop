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
            also: [['(Invoke-Pester $HOME\\hire.Tests.ps1 -PassThru -Output None).Result', 'hire.ps1 is right, so all your tests should pass. Read what the failed one expected, and what it got.'], [PS5_BAD('-le 30', '-lt 30', PS5_HIRE) + PS5_FAILS, 'If somebody changed `-le 30` to `-lt 30`, half an hour would cost £1 less than nothing, and your tests would still pass. Say what 30 minutes should cost, with `Should -Be 0`.'], [PS5_BAD('-le 30', '-le 35', PS5_HIRE) + PS5_FAILS, 'If somebody made 35 minutes free, your tests would still pass. Say what 31 minutes should cost, with `Should -Be 1`.']],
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
            also: [['(Invoke-Pester $HOME\\bins.Tests.ps1 -PassThru -Output None).Result', 'bins.ps1 is right now, so everything should pass. Read what was expected, and what came back.'], [PS5_TEXT('bins.ps1', PS5_BINS) + '\n' + PS5_BFAIL + ' -gt 0', 'If the function stopped with an error when the site’s down, your tests would still pass. Check what it says, with `Should -Be`.'], [PS5_TEXT('bins.ps1', PS5_BINS_D.replace('street = $Street', 'street = "High Street"')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it asked about High Street every time, your tests would still pass. Add the `-ParameterFilter`.'], [PS5_TEXT('bins.ps1', PS5_BINS_D.replace('  } catch {', '    $bin = Invoke-RestMethod $url -Body $ask\n  } catch {\n    try { Invoke-RestMethod $url -Body $ask } catch { }')) + '\n' + PS5_BFAIL + ' -gt 0', 'If it asked twice, your tests would still pass. `-Exactly` makes `-Times 1` mean once, and no more.']],
            nudge: 'It has its own `BeforeAll`, with the new stand-in. The second test has two lines: call the function, then count.',
            hint: '`Context "when it doesn\'t" { BeforeAll { Mock Invoke-RestMethod { throw "No answer" } } … }`, with an `It` for the message, and one for `Should -Invoke Invoke-RestMethod -Times 1 -Exactly -ParameterFilter { $Body.street -eq "Mill Lane" }`.',
            sol: PS5_BT3,
            why: 'Six tests, and they take less than a second. From now on, anybody can change bins.ps1 and know straight away whether it still works, on a night in December or any other.' }
        ]
      }
    ]
  }
);
