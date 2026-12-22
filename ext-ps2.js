/* PowerShell, Level 2 (units ps5 to ps8): scripts other people can use. Functions; data kept in CSV and JSON files; text taken apart and
   matched with patterns; and what to do when something goes wrong. On the same practice PC as Level 1 (language `ps`, sim-win.js).
   Most tasks are scripts, written in the editor (asScript, with @script name.ps1 in the set-up).
   A task that asks for a function has `also`: more calls, tried out of sight on the finished PC, so that a function which only ever gives
   the example's answer doesn't pass. They load the script with a dot first, since a script's functions go when it ends.
   PS2_SPEND is a small spending.csv that adds up to 150.35; PS2_PICS puts three photos named by a camera in Pictures, beside one that isn't. */
var PS2_SPEND = '@text spending.csv | Date,Shop,Item,Cost\\n2026-12-01,Grocer,Weekly shop,48.20\\n2026-12-02,Bakery,Bread,3.40\\n2026-12-04,Chemist,Plasters,4.75\\n2026-12-05,Grocer,Milk and eggs,6.10\\n2026-12-06,Garden centre,Compost,12.50\\n2026-12-08,Grocer,Weekly shop,51.35\\n2026-12-08,Bakery,Cake,14.25\\n2026-12-09,Cafe,Lunch,9.80';
var PS2_JSON = '@text settings.json | {\\n  "name": "Sam",\\n  "theme": "light",\\n  "volume": 7,\\n  "folders": ["Photos", "Music"]\\n}';
var PS2_PICS = '@file Pictures\\IMG_20261114_0932.jpg 3984588\n@file Pictures\\IMG_20261114_1015.jpg 4108311\n@file Pictures\\IMG_20261122_1840.jpg 3771200\n@cd C:\\Users\\Sam\\Pictures';
var PS2_LOG = '@text log.txt | 2026-12-07 09:00 INFO Started\\n2026-12-07 09:02 ERROR Printer is out of paper\\n2026-12-07 09:20 INFO Printed 14 pages\\n2026-12-08 09:00 INFO Started\\n2026-12-08 09:05 ERROR No reply from the scanner\\n2026-12-08 09:06 ERROR No reply from the scanner\\n2026-12-08 09:30 INFO Finished';
var PS2_TOOLS = '@text tools.ps1 | function Get-Share {\\n  param($Total, $People = 2)\\n  $Total / $People\\n}\\nfunction Get-Newest {\\n  param($Folder)\\n  $f = Get-ChildItem $Folder -File |\\n    Sort-Object LastWriteTime |\\n    Select-Object -Last 1\\n  $f.Name\\n}\n@policy RemoteSigned';
var PS2_LOAD = function (name) { return '. .\\' + name + '.ps1 | Out-Null; '; };
var PS2_SHARE = 'function Get-Share {\n  param($Total, $People = 2)\n  $Total / $People\n}';
/* the builds, a stage at a time */
var PS2_BOX = '# toolbox.ps1\nfunction Get-FolderSize {\n  param($Folder)\n  $m = Get-ChildItem $Folder -File |\n    Measure-Object Length -Sum\n  [math]::Round($m.Sum / 1MB, 1)\n}';
var PS2_BOX2 = 'function Get-Biggest {\n  param($Folder, $Count = 3)\n  Get-ChildItem $Folder -File |\n    Sort-Object Length -Descending |\n    Select-Object Name, Length -First $Count\n}';
var PS2_BOX3 = 'function Get-Summary {\n  param($Folder)\n  $size = Get-FolderSize $Folder\n  $top = Get-Biggest $Folder 1\n  "$Folder holds $size MB. Biggest: $($top.Name)"\n}';
var PS2_M1 = '# money.ps1\n$rows = Import-Csv spending.csv\n$sum = ($rows | Measure-Object Cost -Sum).Sum\n$total = [math]::Round($sum, 2)\n"$($rows.Count) trips, $total in all"';
var PS2_M2 = PS2_M1 + '\n$shops = $rows | Group-Object Shop |\n  ForEach-Object {\n    $s = $_.Group | Measure-Object Cost -Sum\n    [PSCustomObject]@{\n      Shop   = $_.Name\n      Visits = $_.Count\n      Total  = [math]::Round($s.Sum, 2)\n    }\n  } | Sort-Object Total -Descending\n$shops';
var PS2_R0 = '# rename.ps1\n$pattern = \'^IMG_(\\d{4})(\\d\\d)(\\d\\d)_\'\nforeach ($f in Get-ChildItem *.jpg) {\n';
var PS2_R1 = PS2_R0 + '  if ($f.Name -match $pattern) {\n    $new = $f.Name -replace $pattern, \'$1-$2-$3 \'\n    "$($f.Name) -> $new"\n  }\n}';
var PS2_R2 = PS2_R1.replace('    "$($f.Name) -> $new"', '    Rename-Item $f.FullName $new -WhatIf');
var PS2_B0 = '# backup.ps1\n$files = "report.docx", "rota.xlsx", "budget.xlsx"\nif (-not (Test-Path Backup)) {\n  New-Item -ItemType Directory Backup | Out-Null\n}\n';
var PS2_B1 = PS2_B0 + 'foreach ($f in $files) {\n  try {\n    Copy-Item $f Backup -ErrorAction Stop\n    "Copied $f"\n  } catch {\n    Write-Warning "Missed $f"\n  }\n}';
var PS2_B2 = PS2_B0 + '$ok = 0\n' + PS2_B1.slice(PS2_B0.length).replace('    "Copied $f"', '    "Copied $f"\n    $ok++') + '\n$result = "Backed up $ok of $($files.Count) files"\n$result';
COURSE_PS.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'ps5', title: 'Commands of your own',
    lessons: [
      {
        id: 'ps5l1', title: 'Functions', blurb: 'Give a few lines a name, and use them like a cmdlet',
        steps: [
          { t: 'learn', h: 'A command you made', fig: 'ps-function',
            md: 'A function is a few lines with a name. Write it once, and the name becomes a command you can use as often as you like.\n\nName it the way cmdlets are named: a verb, a dash and a noun.',
            code: 'function Get-Greeting {\n  "Good morning, Sam"\n}\nGet-Greeting\nGet-Greeting' },
          { t: 'learn', h: 'Give it something to work on',
            md: '`param` lists what the function is given. Each one is a variable inside, and a setting with a dash outside, like any cmdlet’s.\n\nLeave the setting’s name out, and the values are taken in order.',
            code: 'function Get-Greeting {\n  param($Name)\n  "Good morning, $Name"\n}\nGet-Greeting -Name Jo\nGet-Greeting Alex' },
          { t: 'blank', q: 'Finish the function, so that `Get-Double 21` shows 42', code: 'function Get-Double {\n  ___($Number)\n  ___ * 2\n}\nGet-Double 21', gaps: ['param', '$Number'],
            opts: ['param', '$Number', 'function', 'Number', 'foreach'],
            why: '`param` says what the function is given, and `$Number` is how it’s used inside.' },
          { t: 'code', asScript: true, setup: '@script share.ps1', show: true, say: true,
            q: 'Write `Get-Share`, which works out what each person pays.',
            md: '- It’s given `$Total` and `$People`, in that order.\n- It divides one by the other.\n\nUnder it, use it to share 60 between 4 people. It should show 15.', starter: '# share.ps1\n',
            must: [[/function\s+get-share/i, 'Start with `function Get-Share {`, so that the name becomes a command.'], [/param\s*\(/i, 'Say what it’s given, with `param($Total, $People)` as the first line inside.']],
            also: [[PS2_LOAD('share') + 'Get-Share 10 4', 'It works for 60 and 4, but `Get-Share 10 4` should give 2.5. Use the two variables in the sum, not the numbers themselves.'], [PS2_LOAD('share') + 'Get-Share -People 5 -Total 100', '`Get-Share -People 5 -Total 100` should give 20. Call the two settings `$Total` and `$People`.']],
            hint: '`function Get-Share {`, `param($Total, $People)`, `$Total / $People`, `}`, then `Get-Share 60 4`.',
            sol: '# share.ps1\nfunction Get-Share {\n  param($Total, $People)\n  $Total / $People\n}\nGet-Share 60 4' },
          { t: 'learn', h: 'What to do if you don’t say',
            md: 'Give a setting a value in `param`, and that’s what is used when nobody gives another. It saves typing for the usual case.',
            code: PS2_SHARE + '\nGet-Share 60\nGet-Share 60 -People 5' },
          { t: 'choice', q: 'With that function, what does `Get-Share 30 3` show?', opts: ['10', '15', '30', '90'], a: 0,
            why: 'The values are taken in order: 30 is the total and 3 is the people. The 2 is only used when no number of people is given.' },
          { t: 'learn', h: 'Say what kind of value', oops: true,
            md: 'Put a type in front, and PowerShell checks what it’s given. `[int]` is a whole number, `[double]` is any number and `[string]` is text.\n\nHere it’s given a word, so it stops before it does anything, and says which setting was wrong.',
            code: 'function Get-Share {\n  param([double]$Total, [int]$People = 2)\n  $Total / $People\n}\nGet-Share 60 two' },
          { t: 'spot', q: 'PowerShell says it doesn’t know `Get-Share`, though it’s in the script. Which line is in the wrong place?', code: 'Get-Share 60 3\nfunction Get-Share {\n  param($Total, $People)\n  $Total / $People\n}', a: 1,
            why: 'A script runs from the top. On line 1 there’s no such function yet, so functions go first and the lines that use them go last.' },
          { t: 'code', asScript: true, setup: '@script convert.ps1', show: true, say: true,
            q: 'Write `ConvertTo-Km`, which turns miles into kilometres.',
            md: '- It’s given `$Miles`, which is a `[double]`. If nobody says, it’s 1.\n- A mile is 1.609 kilometres. Round the answer to one decimal place.\n\nThen use it on 26.2 miles, a marathon. It should show 42.2.', starter: '# convert.ps1\n',
            must: [[/function\s+convertto-km/i, 'Call the function `ConvertTo-Km`.'], [/\[(double|decimal|float|single)\]\s*\$miles/i, 'Put `[double]` in front of `$Miles` in `param`, so that a word is refused.'], [/\$miles\s*=\s*1\b/i, 'Give `$Miles` the value 1 in `param`, for when nobody says how many.']],
            also: [[PS2_LOAD('convert') + 'ConvertTo-Km 10', '`ConvertTo-Km 10` should give 16.1. Multiply `$Miles` by 1.609, then round.'], [PS2_LOAD('convert') + 'ConvertTo-Km', '`ConvertTo-Km` on its own should give 1.6, the kilometres in one mile.']],
            hint: 'The first line inside is `param([double]$Miles = 1)`. The second is `[math]::Round($Miles * 1.609, 1)`.',
            sol: '# convert.ps1\nfunction ConvertTo-Km {\n  param([double]$Miles = 1)\n  [math]::Round($Miles * 1.609, 1)\n}\nConvertTo-Km 26.2',
            why: 'It has a verb, a noun, a setting, a type and a value for when none is given. That’s most of what a real cmdlet has.' }
        ]
      },
      {
        id: 'ps5l2', title: 'What a function hands back', blurb: 'Answers, notes, and keeping your functions',
        steps: [
          { t: 'learn', h: 'Its answer goes in a variable',
            md: 'Whatever a function would show is what it hands back. Put it in a variable, and nothing appears on the screen: the answer is kept for later.',
            code: PS2_SHARE + '\n$each = Get-Share 60 4\n"Each pays $each"' },
          { t: 'learn', h: 'A note isn’t part of the answer',
            md: 'Text in quotes on a line of its own would become part of the answer. `Write-Host` doesn’t: it goes to the screen and nowhere else.\n\nUse it to say what’s going on, and never for the answer itself.',
            code: 'function Get-Share {\n  param($Total, $People = 2)\n  Write-Host "Sharing $Total"\n  $Total / $People\n}\n$each = Get-Share 60 4\n"Each pays $each"' },
          { t: 'choice', q: 'This function has a line of text and then a number: `function Get-Five { "Here you are"; 5 }`. After `$x = Get-Five`, what’s in `$x`?',
            opts: ['Both: the text, then the number', 'The number, as it’s the last line', 'The text, as it’s the first line', 'Nothing, as there’s no `return`'], a: 0,
            why: 'Everything that isn’t put somewhere is handed back, so `$x` is a list of two things. Adding 1 to it wouldn’t give 6. That’s what `Write-Host` is for.' },
          { t: 'learn', h: 'Stop here',
            md: '`return` hands something back and leaves the function at once. The lines after it don’t run.\n\nIt’s useful near the top, to deal with a problem and get out.',
            code: 'function Get-Size {\n  param($Path)\n  if (-not (Test-Path $Path)) {\n    return "No such file"\n  }\n  (Get-Item $Path).Length\n}\nGet-Size Documents\\notes.txt\nGet-Size Documents\\plan.txt' },
          { t: 'code', asScript: true, setup: '@files\n@script newest.ps1', show: true, say: true,
            q: 'Write `Get-Newest`, which hands back the name of the newest file in a folder.',
            md: '- It’s given `$Folder`.\n- It hands back the name and nothing else, as text.\n\nThen use it on Downloads. It should show team-list.csv.', starter: '# newest.ps1\n',
            must: [[/function\s+get-newest/i, 'Call the function `Get-Newest`.'], [/param\s*\(|function\s+get-newest\s*\(/i, 'Say what it’s given, with `param($Folder)`.']],
            also: [[PS2_LOAD('newest') + 'Get-Newest Documents', 'It works for Downloads, but `Get-Newest Documents` should give report.docx. Look in `$Folder`, and sort by `LastWriteTime`.']],
            nudge: 'Sort the files by `LastWriteTime`, take one, and then get its `Name` with a dot.',
            hint: '`$f = Get-ChildItem $Folder -File | Sort-Object LastWriteTime | Select-Object -Last 1`, then `$f.Name`.',
            showMsg: 'It ran, but it didn’t show team-list.csv on its own. Hand back `$f.Name`, not the whole file object.',
            sol: '# newest.ps1\nfunction Get-Newest {\n  param($Folder)\n  $f = Get-ChildItem $Folder -File |\n    Sort-Object LastWriteTime |\n    Select-Object -Last 1\n  $f.Name\n}\nGet-Newest Downloads' },
          { t: 'learn', h: 'What happens inside stays inside',
            md: 'A variable set in a function belongs to that function, and goes when it ends. The `$total` outside isn’t touched, even though the name is the same.\n\nSo you can borrow a function without worrying about which names it uses.',
            code: '$total = 100\nfunction Set-Total {\n  $total = 5\n}\nSet-Total\n$total' },
          { t: 'learn', h: 'Scripts can be given things too',
            md: 'Put `param` at the very top of a script, and the script takes settings in the same way. Nobody has to open it to change the folder.',
            setup: '@files\n@text big.ps1 | param($Folder = "Downloads", $Top = 3)\\nGet-ChildItem $Folder -File |\\n  Sort-Object Length -Descending |\\n  Select-Object Name, Length -First $Top\n@policy RemoteSigned', code: 'Get-Content big.ps1\n.\\big.ps1 -Top 2' },
          { t: 'learn', h: 'Load your functions',
            md: 'When a script ends, its functions go with it. To keep them, put a dot and a space in front. The script then runs in this window itself, and its functions stay until you close it.\n\nKeep your functions in one file, and one line brings them all back.',
            setup: PS2_TOOLS, code: '. .\\tools.ps1\nGet-Share 60 4' },
          { t: 'choice', q: 'You run `.\\tools.ps1`, and nothing goes wrong. Then `Get-Share 60 4` says there’s no such command. Why?',
            opts: ['It ran without the dot in front, so its functions went when it ended', 'Functions can only be used inside the file where they were written', 'The execution policy lets scripts run, and stops the functions in them', 'A function has to be used once in its own script before it works outside'], a: 0,
            why: '`. .\\tools.ps1` has a dot and a space first, which runs the script in this window. Without them it runs in a space of its own, and that’s thrown away at the end.' },
          { t: 'code', setup: '@files\n' + PS2_TOOLS, show: true,
            q: 'tools.ps1 is in this folder, and has a function called `Get-Newest`. Load the file’s functions, then get the name of the newest file in Downloads.', starter: ``,
            must: [[/(^|\n|;)\s*\.\s+\S*tools\.ps1/i, 'Load the functions first: a dot, a space, then `.\\tools.ps1`.'], [/get-newest/i, 'Use `Get-Newest`, from tools.ps1, to find it.']],
            hint: '`. .\\tools.ps1`, then `Get-Newest Downloads`.',
            sol: '. .\\tools.ps1\nGet-Newest Downloads' }
        ]
      },
      {
        id: 'ps5l3', title: 'Build: a toolbox', blurb: 'Three functions in one file, and one that uses the others', build: true,
        steps: [
          { t: 'learn', h: 'One file, many tools',
            md: 'You’ll write toolbox.ps1, a file of functions for looking after folders: how full is it, what’s biggest, and the two together in one sentence.\n\nEach is given a folder, so the same three work on any folder on the PC. Under each one, you’ll use it on Downloads to see it work.' },
          { t: 'code', asScript: true, setup: '@files\n@script toolbox.ps1', show: true, say: true, q: 'Stage 1. Write `Get-FolderSize`, which adds up the files in a folder.',
            md: '- It’s given `$Folder`.\n- It hands back the size of the files in it, in megabytes, rounded to one decimal place.\n\nUse it on Downloads. The number is 7506.5.', starter: '# toolbox.ps1\n',
            must: [[/function\s+get-foldersize/i, 'Call the function `Get-FolderSize`.']],
            also: [[PS2_LOAD('toolbox') + 'Get-FolderSize Pictures', 'It works for Downloads, but not for another folder. Use `$Folder` in the function, not the name Downloads.']],
            nudge: '`Measure-Object Length -Sum` adds up the sizes. Its answer has a `Sum`, in bytes.',
            hint: '`$m = Get-ChildItem $Folder -File | Measure-Object Length -Sum`, then `[math]::Round($m.Sum / 1MB, 1)`.',
            sol: PS2_BOX + '\nGet-FolderSize Downloads' },
          { t: 'code', asScript: true, carry: true, setup: '@files\n@script toolbox.ps1', show: true, q: 'Stage 2. Add `Get-Biggest`, which gets the biggest files.',
            md: '- It’s given `$Folder`, and `$Count`, which is 3 if nobody says.\n- It hands back the `Name` and `Length` of that many files, biggest first.\n\nAt the bottom, use it on Downloads without saying how many.', starter: PS2_BOX + '\nGet-FolderSize Downloads',
            must: [[/function\s+get-biggest/i, 'Call the new function `Get-Biggest`, and keep `Get-FolderSize` as it is.'], [/\$count\s*=\s*3/i, 'Give `$Count` the value 3 in `param`.']],
            also: [[PS2_LOAD('toolbox') + 'Get-Biggest Downloads 1', '`Get-Biggest Downloads 1` should give one file. Use `$Count` after `-First`.'], [PS2_LOAD('toolbox') + 'Get-Biggest Documents', '`Get-Biggest Documents` should look in Documents. Use `$Folder` in the function.'], [PS2_LOAD('toolbox') + 'Get-FolderSize Pictures', '`Get-FolderSize` has changed, and gives a different answer now. Put it back as it was.']],
            nudge: 'Sort by `Length` with `-Descending`, then `Select-Object Name, Length -First` and the number.',
            hint: '`param($Folder, $Count = 3)`, then `Get-ChildItem $Folder -File | Sort-Object Length -Descending | Select-Object Name, Length -First $Count`.',
            sol: PS2_BOX + '\n' + PS2_BOX2 + '\nGet-FolderSize Downloads\nGet-Biggest Downloads' },
          { t: 'code', asScript: true, carry: true, setup: '@files\n@script toolbox.ps1', show: true, say: true, q: 'Stage 3. Add `Get-Summary`, which uses the other two and answers in a sentence.',
            md: '- It’s given `$Folder`.\n- It hands back one line, such as: Downloads holds 7506.5 MB. Biggest: Windows11.iso\n\nUse it on Downloads, as the last line.', starter: PS2_BOX + '\n' + PS2_BOX2 + '\nGet-FolderSize Downloads\nGet-Biggest Downloads',
            must: [[/function\s+get-summary/i, 'Call the new function `Get-Summary`.'], [/get-summary[\s\S]*get-foldersize\s+(-folder\s+)?\$folder/i, 'Use `Get-FolderSize $Folder` inside `Get-Summary`, so that the sum is only written once.'], [/get-summary[\s\S]*get-biggest\s+[^\n]*\$folder/i, 'Use `Get-Biggest $Folder 1` inside `Get-Summary` to find the biggest file.']],
            also: [[PS2_LOAD('toolbox') + 'Get-Summary Documents', 'It works for Downloads. For Documents, it should say: Documents holds 0 MB. Biggest: report.docx']],
            nudge: 'Put each function’s answer in a variable first. The biggest file’s name is `$top.Name`, which needs `$( )` inside the quotes.',
            hint: '`$size = Get-FolderSize $Folder`, `$top = Get-Biggest $Folder 1`, then `"$Folder holds $size MB. Biggest: $($top.Name)"`.',
            showMsg: 'It ran, but the sentence isn’t quite right. It should be: Downloads holds 7506.5 MB. Biggest: Windows11.iso',
            sol: PS2_BOX + '\n' + PS2_BOX2 + '\n' + PS2_BOX3 + '\nGet-FolderSize Downloads\nGet-Biggest Downloads\nGet-Summary Downloads',
            why: 'Small functions, each with one job, and one that puts them together. Take the last three lines out, and `. .\\toolbox.ps1` gives you all of it in any window.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'ps6', title: 'Data in files',
    lessons: [
      {
        id: 'ps6l1', title: 'Tables in a text file', blurb: 'CSV: read it, sort it, add it up, save it',
        steps: [
          { t: 'learn', h: 'A spreadsheet in plain text', fig: 'ps-csv',
            md: 'A CSV file is a table saved as text. The first line names the columns, and each line after it is a row, with commas between the values.\n\nSpreadsheets can save one, and so can most banks. `Import-Csv` turns each row into an object.',
            setup: '@files', code: 'Get-Content Downloads\\team-list.csv\nImport-Csv Downloads\\team-list.csv' },
          { t: 'learn', h: 'Rows are objects',
            md: 'Each column is now a property, so everything you know still works: `Where-Object`, `Sort-Object`, `Select-Object` and the dot.',
            setup: '@files', code: '$team = Import-Csv Downloads\\team-list.csv\n$team.Count\n$team[0].Name\n$team | Where-Object Team -eq "Accounts"' },
          { t: 'code', setup: '@files', show: true, q: 'Reception wants the numbers for the Front Desk team. From `Downloads\\team-list.csv`, show the `Name` and `Extension` of the people whose `Team` is Front Desk.', starter: ``,
            must: [[/import-csv|\bipcsv\b/i, 'Read the file with `Import-Csv`, so that each row is an object.']],
            hint: '`Import-Csv Downloads\\team-list.csv | Where-Object Team -eq "Front Desk" | Select-Object Name, Extension`.',
            sol: 'Import-Csv Downloads\\team-list.csv |\n  Where-Object Team -eq "Front Desk" |\n  Select-Object Name, Extension' },
          { t: 'learn', h: 'Everything in it is text',
            md: 'A CSV file doesn’t say what’s a number, so every value arrives as text. `+` then joins two costs end to end.\n\nPut `[double]` in front to make the first a number. The second follows it.',
            setup: PS2_SPEND, code: '$rows = Import-Csv spending.csv\n$rows[0].Cost + $rows[1].Cost\n[double]$rows[0].Cost + $rows[1].Cost' },
          { t: 'choice', q: 'The costs are 48.20, 3.40, 12.50 and 9.80. Sorted with `Sort-Object Cost`, straight from the CSV file, which comes first?',
            opts: ['12.50, since text is sorted a character at a time', '3.40, since it’s the smallest of the four numbers', '48.20, since it’s the first row that’s in the file', '9.80, since shorter text is put before longer text'], a: 0,
            why: 'As text, 1 comes before 3, whatever follows it. The order looks nearly right, which is what makes this one easy to miss.' },
          { t: 'learn', h: 'Sort and add up as numbers',
            md: 'Give `Sort-Object` a block, and it sorts by whatever the block works out: here, the cost as a number.\n\n`Measure-Object` turns text into numbers by itself, so adding up needs nothing extra.',
            setup: PS2_SPEND, code: '$rows = Import-Csv spending.csv\n$rows |\n  Sort-Object { [double]$_.Cost } |\n  Select-Object Item, Cost -Last 3\n($rows | Measure-Object Cost -Sum).Sum' },
          { t: 'blank', q: 'Show only what cost more than 10', code: 'Import-Csv spending.csv |\n  Where-Object { ___$_.Cost ___ 10 }', gaps: ['[double]', '-gt'],
            opts: ['[double]', '-gt', '[string]', '>', '-match'],
            why: 'Without `[double]`, the 10 would be turned into text to match the cost, and 9.80 would count as more than 10.' },
          { t: 'learn', h: 'Save a table',
            md: '`Export-Csv` does the reverse: each object becomes a row. Choose the columns with `Select-Object` first.\n\n`-NoTypeInformation` leaves out a line about types that Windows PowerShell puts at the top. PowerShell 7 leaves it out without being asked.',
            setup: '@files', code: 'Get-ChildItem Downloads\\*.pdf |\n  Select-Object Name, Length |\n  Export-Csv pdfs.csv -NoTypeInformation\nGet-Content pdfs.csv' },
          { t: 'code', setup: '@files', q: 'Make a list for a tidy-up: save the `Name` and `Length` of every file in Downloads over 100MB, in a file here called big.csv.', starter: ``,
            must: [[/export-csv|\bepcsv\b/i, 'Save it with `Export-Csv`, which makes the columns for you.'], [/-not/i, 'Put `-NoTypeInformation` on the end, or the file starts with a line about types that a spreadsheet would show as data.']],
            hint: '`Get-ChildItem Downloads -File`, then `Where-Object Length -gt 100MB`, `Select-Object Name, Length` and `Export-Csv big.csv -NoTypeInformation`, with pipes between.',
            sol: 'Get-ChildItem Downloads -File |\n  Where-Object Length -gt 100MB |\n  Select-Object Name, Length |\n  Export-Csv big.csv -NoTypeInformation' }
        ]
      },
      {
        id: 'ps6l2', title: 'Objects of your own, and JSON', blurb: 'Make rows, group them, and read a settings file',
        steps: [
          { t: 'learn', h: 'Make an object',
            md: '`[PSCustomObject]` turns a hash table into an object, with a property for each pair. It’s how you make a row that no cmdlet gives you.',
            code: '$drink = [PSCustomObject]@{\n  Name  = "Tea"\n  Price = 2.5\n}\n$drink.Price\n$drink' },
          { t: 'learn', h: 'Make a table of them',
            md: 'Make one inside a loop and you get a row each time round. Put `$list =` in front of the loop, and all the rows go into the list.\n\nThe column names are yours to choose.',
            setup: '@files', code: '$pdfs = Get-ChildItem Downloads\\*.pdf\n$list = foreach ($f in $pdfs) {\n  [PSCustomObject]@{\n    File = $f.Name\n    KB   = [int]($f.Length / 1KB)\n  }\n}\n$list' },
          { t: 'code', asScript: true, setup: '@files\n@script photos.ps1', show: true, q: 'Write photos.ps1, which shows a table of the .jpg files in Downloads.',
            md: 'Give it two columns:\n\n- `Photo`: the file’s name without .jpg on the end, which is its `BaseName`.\n- `MB`: its size in megabytes, rounded to one decimal place.', starter: '# photos.ps1\n',
            must: [[/\bphoto\b/i, 'Call the first column `Photo`.'], [/\bmb\b\s*=|["']mb["']/i, 'Call the second column `MB`.']],
            hint: 'Loop with `foreach ($f in Get-ChildItem Downloads\\*.jpg) {`. Inside, make `[PSCustomObject]@{` with `Photo = $f.BaseName` and `MB = [math]::Round($f.Length / 1MB, 1)`.',
            sol: '# photos.ps1\nforeach ($f in Get-ChildItem Downloads\\*.jpg) {\n  [PSCustomObject]@{\n    Photo = $f.BaseName\n    MB    = [math]::Round($f.Length / 1MB, 1)\n  }\n}' },
          { t: 'learn', h: 'Put like with like',
            md: '`Group-Object` sorts objects into piles that share a value. Each pile is an object too: `Name` is what they share, `Count` is how many, and `Group` holds the objects themselves.',
            setup: PS2_SPEND, code: '$piles = Import-Csv spending.csv |\n  Group-Object Shop\n$piles | Select-Object Name, Count\n$piles[0].Group' },
          { t: 'blank', q: 'Show what was spent at each shop', code: 'Import-Csv spending.csv | Group-Object ___ |\n  ForEach-Object {\n    $m = $_.___ | Measure-Object Cost -Sum\n    "$($_.___): $($m.Sum)"\n  }', gaps: ['Shop', 'Group', 'Name'],
            opts: ['Shop', 'Group', 'Name', 'Count', 'Cost'],
            why: 'Pile the rows up by `Shop`. In each pile, `Group` holds the rows to add up, and `Name` is the shop.' },
          { t: 'learn', h: 'Files with things inside things',
            md: 'A table can’t hold a list inside a setting. JSON can, and many programs and websites use it: names and values in `{ }`, and lists in `[ ]`.\n\n`-Raw` reads the file as one piece, and `ConvertFrom-Json` turns it into an object.',
            setup: PS2_JSON, code: 'Get-Content settings.json\n$s = Get-Content settings.json -Raw |\n  ConvertFrom-Json\n$s.theme\n$s.folders[0]' },
          { t: 'learn', h: 'Change it, and save it',
            md: 'Change the object, then turn it back into text with `ConvertTo-Json`. Windows PowerShell spaces it out in its own way, but it means the same.\n\nThe numbers stay numbers, too. In JSON, `7` and `"7"` are different.',
            setup: PS2_JSON, code: '$s = Get-Content settings.json -Raw |\n  ConvertFrom-Json\n$s.volume = 5\n$s | ConvertTo-Json |\n  Set-Content settings.json\nGet-Content settings.json' },
          { t: 'code', setup: PS2_JSON, q: 'Change the `theme` in settings.json from light to dark, and save the file.', starter: ``,
            must: [[/convertfrom-json/i, 'Turn the file into an object first, with `ConvertFrom-Json`. Then the theme is a property that you can change.'], [/convertto-json/i, 'Turn the object back into JSON with `ConvertTo-Json` before you save it.']],
            nudge: 'It’s three steps: read it into a variable, change one property, then save it.',
            hint: '`$s = Get-Content settings.json -Raw | ConvertFrom-Json`, `$s.theme = "dark"`, then `$s | ConvertTo-Json | Set-Content settings.json`.',
            sol: '$s = Get-Content settings.json -Raw | ConvertFrom-Json\n$s.theme = "dark"\n$s | ConvertTo-Json | Set-Content settings.json' },
          { t: 'choice', q: 'You need to save a list of 300 members, each with a name, a phone number and the date they joined. Jo will open it in a spreadsheet. Which suits it?',
            opts: ['CSV: every row has the same columns, and spreadsheets open it', 'JSON: it keeps the phone numbers as numbers, and not as text', 'JSON: a CSV file is too small to hold as many as 300 rows', 'Neither: a spreadsheet only opens files of its own kind'], a: 0,
            why: 'Rows that all have the same columns are what CSV is for. JSON is for shapes a table can’t hold, such as settings with lists inside. Phone numbers are best as text, or the 0 at the front can be lost.' }
        ]
      },
      {
        id: 'ps6l3', title: 'Build: where the money went', blurb: 'From a list of spending to a table for each shop', build: true,
        steps: [
          { t: 'learn', h: 'Eight trips to the shops',
            md: 'spending.csv is what a bank might give you: a date, a shop, what it was and the cost. You’ll write money.ps1, which adds it up, works out how much went to each shop, and saves that as a table of its own.\n\nIt would do the same for a whole year.',
            setup: PS2_SPEND, code: 'Import-Csv spending.csv' },
          { t: 'code', asScript: true, setup: PS2_SPEND + '\n@script money.ps1', show: true, say: true, q: 'Stage 1. Say how many trips there were, and what they came to.',
            md: '- Read spending.csv into `$rows`.\n- Add up `Cost`, rounded to two decimal places, in `$total`.\n- Show one line: 8 trips, 150.35 in all', starter: '# money.ps1\n',
            must: [[/\$rows\s*=\s*(import-csv|ipcsv)/i, 'Read the file into `$rows` with `Import-Csv`. The next stage uses it again.'], [/\$rows\.count|\$rows\s*\|\s*measure/i, 'Let the script count the rows, with `$rows.Count`.'], [/measure-object|\bmeasure\b|\+=/i, 'Let the script add up the costs, with `Measure-Object Cost -Sum`.']],
            nudge: '`Measure-Object Cost -Sum` gives an object. The number is its `Sum`.',
            hint: '`$rows = Import-Csv spending.csv`, `$sum = ($rows | Measure-Object Cost -Sum).Sum`, `$total = [math]::Round($sum, 2)`, then `"$($rows.Count) trips, $total in all"`.',
            showMsg: 'It ran, but the line isn’t quite right. It should be: 8 trips, 150.35 in all',
            sol: PS2_M1 },
          { t: 'code', asScript: true, carry: true, setup: PS2_SPEND + '\n@script money.ps1', show: true, q: 'Stage 2. Make a table with a row for each shop.',
            md: '- Group the rows by `Shop`.\n- For each group, make an object with `Shop`, `Visits` and `Total`, rounded to two decimal places.\n- Keep them in `$shops`, with the biggest `Total` first, and show it.', starter: PS2_M1,
            must: [[/group-object|\|\s*group\b/i, 'Pile the rows up by shop first, with `Group-Object Shop`.'], [/\$shops\s*=/i, 'Keep the table in `$shops`. The next stage saves it.']],
            nudge: 'Inside `ForEach-Object`, `$_` is a group: its `Name`, its `Count`, and its rows in `Group`. Work out the sum before you make the object.',
            hint: '`$shops = $rows | Group-Object Shop | ForEach-Object {`, `$s = $_.Group | Measure-Object Cost -Sum`, then `[PSCustomObject]@{ Shop = $_.Name; Visits = $_.Count; Total = [math]::Round($s.Sum, 2) }`, `} | Sort-Object Total -Descending`, and `$shops` on a line of its own.',
            showMsg: 'It ran, but the table isn’t quite right. It should have `Shop`, `Visits` and `Total`, in that order, with Grocer at the top.',
            sol: PS2_M2 },
          { t: 'code', asScript: true, carry: true, setup: PS2_SPEND + '\n@script money.ps1', show: true, say: true, q: 'Stage 3. Save the table, and say where most of it went.',
            md: '- Save `$shops` as shops.csv.\n- As the last line, show: Most went to Grocer: 105.65', starter: PS2_M2,
            must: [[/export-csv|\bepcsv\b/i, 'Save `$shops` with `Export-Csv`.'], [/-not/i, 'Put `-NoTypeInformation` after the file’s name, to leave out the line about types.'], [/\$shops\s*\[\s*0\s*\]|\$shops\s*\|\s*select-object\s+-first/i, 'Get the shop from the table: `$shops[0]` is the first row, which is the biggest.']],
            nudge: '`$shops[0]` is the top row, with a `Shop` and a `Total`. Inside quotes, each needs `$( )`.',
            hint: '`$shops | Export-Csv shops.csv -NoTypeInformation`, then `"Most went to $($shops[0].Shop): $($shops[0].Total)"`.',
            showMsg: 'The table’s saved. Now show the last line: Most went to Grocer: 105.65',
            sol: PS2_M2 + '\n$shops | Export-Csv shops.csv -NoTypeInformation\n"Most went to $($shops[0].Shop): $($shops[0].Total)"',
            why: 'A file goes in, and a sentence and a smaller file come out. Point it at next month’s file, and all of it is worked out again without you changing a line.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'ps7', title: 'Text and patterns',
    lessons: [
      {
        id: 'ps7l1', title: 'Cut, join and swap', blurb: 'Take text apart, and put it back differently',
        steps: [
          { t: 'learn', h: 'Cut text into a list',
            md: '`-split` cuts text wherever it finds what you give it, and hands back a list of the pieces. What it cut on is gone.',
            code: '$line = "Jo Patel, Alex Reid, Priya Shah"\n$line -split ", "' },
          { t: 'learn', h: 'Take the piece you want',
            md: 'The pieces are numbered from 0, like any list, and `[-1]` is the last. Put brackets round the cut, or keep the pieces in a variable first.',
            code: '$parts = "Jo Patel" -split " "\n$parts[0]\n$parts[-1]\n("2026-12-08" -split "-")[0]' },
          { t: 'code', q: '`$address` holds the web address of a file. Cut it up, and show only the last piece, december.xlsx.', show: true, say: true, only: true, starter: '$address = "loop.example/rotas/december.xlsx"\n',
            must: [[/-split|\.split\s*\(/i, 'Cut `$address` into pieces with `-split "/"`.'], [/\[\s*-1\s*\]|\[\s*2\s*\]|-last\s+1/i, 'Take the last piece, with `[-1]`.']],
            hint: '`($address -split "/")[-1]`.',
            sol: '$address = "loop.example/rotas/december.xlsx"\n($address -split "/")[-1]' },
          { t: 'learn', h: 'Join a list into text',
            md: '`-join` is the other way round: a list goes in, and one piece of text comes out, with whatever you choose between the values.\n\nCut and join together, and you can change what’s in between.',
            code: '$days = "Mon", "Wed", "Fri"\n$days -join " and "\n("Mon,Wed,Fri" -split ",") -join "; "' },
          { t: 'learn', h: 'Swap every match',
            md: '`-replace` swaps every place it finds something. It doesn’t mind about capitals. Leave out the second part, and what it finds is taken away.\n\nThe variable isn’t changed: you get new text back.',
            code: '$name = "Minutes Draft 3.docx"\n$name -replace " ", "-"\n$name -replace "draft ", "v"\n$name -replace " draft"' },
          { t: 'blank', q: 'Turn `2026/12/08` into `2026-12-08`', code: '$date = "2026/12/08"\n$date ___ "/"___ "-"', gaps: ['-replace', ','],
            opts: ['-replace', ',', '-join', '-split', '.'],
            why: '`-replace` takes two things with a comma between them: what to look for, and what to put there.' },
          { t: 'learn', h: 'Tidy what people type',
            md: 'People leave spaces on the ends, and mix up their capitals. `Trim()` takes the spaces off both ends, and `ToLower()` puts it all in small letters. One can follow the other.\n\nTidy text first, and then compare it.',
            code: '$typed = "  Jo.Patel@Example.COM "\n$typed.Trim().ToLower()' },
          { t: 'fix', q: 'This should show one tidy name for a web page, sam-hill. It shows two untidy ones instead. Mend it.', show: true, say: true,
            starter: '$name = "Sam Hill"\n$name -replace " ", "-"\n$name.ToLower()',
            mustNot: [[/^\s*\$name\s+-replace[^\n)]*\n/im, 'Line 2 still shows the name with its capitals. Put the new text back in `$name`, or do both on one line.']],
            hint: '`-replace` gives new text and leaves `$name` alone. Put it in brackets, and use the dot on that: `($name -replace " ", "-").ToLower()`.',
            sol: '$name = "Sam Hill"\n($name -replace " ", "-").ToLower()' },
          { t: 'code', asScript: true, setup: '@files\n@script logins.ps1', show: true, say: true, q: 'Write logins.ps1, which shows a login for each person in `Downloads\\team-list.csv`.',
            md: 'A login is the person’s name in small letters, with a dot in place of the space. Jo Patel’s is `jo.patel`.\n\nIt should show four of them, in the order they’re in the file.', starter: '# logins.ps1\n',
            must: [[/import-csv|\bipcsv\b/i, 'Read the names from the file, with `Import-Csv`.'], [/foreach|%\s*\{/i, 'Go through the people one at a time, with `foreach`.']],
            nudge: 'Each row has a `Name`. Swap the space, then make it small letters.',
            hint: '`foreach ($p in Import-Csv Downloads\\team-list.csv) {`, then `($p.Name -replace " ", ".").ToLower()`, then `}`.',
            sol: '# logins.ps1\nforeach ($p in Import-Csv Downloads\\team-list.csv) {\n  ($p.Name -replace " ", ".").ToLower()\n}' }
        ]
      },
      {
        id: 'ps7l2', title: 'Patterns', blurb: 'Describe the text you want, and pick parts out of it',
        steps: [
          { t: 'learn', h: 'Does it look like this?',
            md: '`-match` asks whether text fits a pattern. In a pattern, `\\d` stands for any digit, so four of them in a row means a four-digit number.\n\nThis way of writing patterns is called regular expressions. Most programming languages use it.',
            code: '"invoice-1043.pdf" -match \'\\d\\d\\d\\d\'\n"team-list.csv" -match \'\\d\\d\\d\\d\'' },
          { t: 'learn', h: 'The pieces you’ll use most',
            md: '- `\\d` is a digit, `\\w` is a letter, digit or underscore, and `.` is any character at all.\n- `+` means one or more of the thing before it, and `{4}` means exactly four.\n- `^` is the start of the text, and `$` is the end.\n- `\\.` is a real dot.\n\nWrite patterns in single quotes, so that PowerShell leaves the `$` alone.',
            code: '"invoice-1043.pdf" -match \'^invoice-\\d+\\.pdf$\'\n"old invoice-1043.pdf" -match \'^invoice\'' },
          { t: 'choice', q: 'A door code is four digits, with nothing before or after. Which pattern fits only that?', mono: true,
            opts: ['`^\\d{4}$`', '`\\d{4}`', '`^\\d+$`', '`....`'], a: 0,
            why: 'Without `^` and `$`, 123456 would fit, because it has four digits in it somewhere. `\\d+` allows any number of digits, and four dots fit any four characters.' },
          { t: 'learn', h: 'Pick out a part',
            md: 'Put brackets round part of a pattern, and what fits there is caught for you. After a `-match` that’s `True`, the first pair of brackets is in `$Matches[1]`, the second is in `$Matches[2]`, and all of it is in `$Matches[0]`.',
            code: 'if ("invoice-1043.pdf" -match \'(\\d+)\\.pdf\') {\n  "Invoice number $($Matches[1])"\n}', fig: 'ps-match' },
          { t: 'code', asScript: true, setup: '@files\n@script numbers.ps1', show: true, say: true, only: true, q: 'Write numbers.ps1, which shows the number of each invoice in Downloads.',
            md: 'The invoices are called invoice-1043.pdf, invoice-1044.pdf and so on. Other files are in there too.\n\nShow the numbers alone, one on each line, with the lowest first.', starter: '# numbers.ps1\n',
            must: [[/-match|-replace|-split/i, 'Use a pattern to find the number, with `-match` and brackets round the digits.']],
            nudge: 'Loop through the files. If a file’s `Name` fits the pattern, the number is in `$Matches[1]`.',
            hint: '`foreach ($f in Get-ChildItem Downloads) {`, `if ($f.Name -match \'^invoice-(\\d+)\') {`, `$Matches[1]`, then `}` and `}`.',
            sol: '# numbers.ps1\nforeach ($f in Get-ChildItem Downloads) {\n  if ($f.Name -match \'^invoice-(\\d+)\') {\n    $Matches[1]\n  }\n}' },
          { t: 'learn', h: 'Search inside files',
            md: '`Select-String` looks for a pattern in files, and shows each line that fits, with the file’s name and the line’s number in front.\n\nWhat it hands on are objects, so you can count them, or get the `LineNumber`.',
            setup: PS2_LOG, code: 'Select-String log.txt -Pattern "ERROR"\n(Select-String log.txt -Pattern "INFO").Count' },
          { t: 'code', setup: PS2_LOG, show: true, only: true, q: 'log.txt is a log from the office. Show the lines from 8 December that have ERROR in them.', starter: ``,
            must: [[/select-string|\bsls\b/i, 'Search the file with `Select-String`.']],
            nudge: 'Each line starts with a date and a time, and the word comes after. Between the two, `.+` fits anything.',
            hint: '`Select-String log.txt -Pattern \'^2026-12-08.+ERROR\'`.',
            sol: 'Select-String log.txt -Pattern \'^2026-12-08.+ERROR\'' },
          { t: 'learn', h: 'Swap, and keep the parts',
            md: '`-replace` takes patterns as well. In the second half, `$1` is what the first brackets caught, and `$2` is what the second did, so you can put them back in another order.\n\nSingle quotes matter here. In double quotes, PowerShell would look for a variable called `$1`.',
            code: '"Patel, Jo" -replace \'(\\w+), (\\w+)\', \'$2 $1\'\n$d = "08/12/2026"\n$d -replace \'(\\d+)/(\\d+)/(\\d+)\', \'$3-$2-$1\'' },
          { t: 'spot', q: 'This should show “report”. It shows “.docx” instead. Which line is wrong?', code: '$name = "report.docx"\n$name -match \'^(\\w+)(\\.\\w+)$\'\n$Matches[2]', a: 3,
            why: 'The first brackets catch the name, and the second catch the dot and what follows. Line 3 asks for the second.' },
          { t: 'code', q: 'Change the date in `$text` from year first to day first, so that it reads: Due 24/12/2026', show: true, say: true, starter: '$text = "Due 2026-12-24"\n',
            must: [[/-replace/i, 'Use `-replace`, with brackets round the year, the month and the day.'], [/\$3/, 'Put the parts back in a new order, with `$3`, `$2` and `$1`.']],
            hint: '`$text -replace \'(\\d+)-(\\d+)-(\\d+)\', \'$3/$2/$1\'`.',
            sol: '$text = "Due 2026-12-24"\n$text -replace \'(\\d+)-(\\d+)-(\\d+)\', \'$3/$2/$1\'' }
        ]
      },
      {
        id: 'ps7l3', title: 'Build: name the photos properly', blurb: 'From IMG_20261114_0932 to a date you can read', build: true,
        steps: [
          { t: 'learn', h: 'Names a camera chose',
            md: 'A phone calls its photos things like IMG_20261114_0932.jpg. The date is in there: 14 November 2026, at 9.32. You’ll write rename.ps1, which turns that into `2026-11-14 0932.jpg`, and leaves any other photo alone.\n\nYou’re in Pictures. First you’ll see the new names, then rehearse, and then do it.',
            setup: PS2_PICS, code: 'Get-ChildItem *.jpg | Select-Object Name' },
          { t: 'code', asScript: true, setup: PS2_PICS + '\n@script rename.ps1', show: true, say: true, q: 'Stage 1. For each photo a camera named, show the old name and the new one.',
            md: 'The pattern and the loop are written for you. The three pairs of brackets catch the year, the month and the day.\n\n- If the file’s `Name` fits `$pattern`, put the new name in `$new`, with `-replace`.\n- Show a line such as: IMG_20261114_0932.jpg -> 2026-11-14 0932.jpg', starter: PS2_R0 + '\n}',
            must: [[/-match/i, 'Ask first whether the name fits, with `if ($f.Name -match $pattern)`. team-photo.jpg should be left alone.'], [/\$new\s*=/i, 'Put the new name in `$new`. The next stage uses it.']],
            nudge: 'In the second half of `-replace`, `$1`, `$2` and `$3` are the year, the month and the day. The pattern ends at the second `_`, so a space goes there.',
            hint: '`if ($f.Name -match $pattern) {`, `$new = $f.Name -replace $pattern, \'$1-$2-$3 \'`, `"$($f.Name) -> $new"`, `}`.',
            showMsg: 'It ran, but the lines aren’t quite right. The last one should be: IMG_20261122_1840.jpg -> 2026-11-22 1840.jpg',
            sol: PS2_R1 },
          { t: 'code', asScript: true, carry: true, setup: PS2_PICS + '\n@script rename.ps1', show: true, q: 'Stage 2. The names look right, so rehearse.',
            md: 'In place of the line that shows the names, use `Rename-Item` with `-WhatIf` on the end. It should say what it would do to each of the three photos, and rename nothing yet.', starter: PS2_R1,
            must: [[/rename-item/i, 'Use `Rename-Item`, with the file’s `FullName` and then `$new`.'], [/-whatif/i, 'Put `-WhatIf` on the end. This stage is the rehearsal.']],
            nudge: '`Rename-Item` takes the file first, then its new name.',
            hint: '`Rename-Item $f.FullName $new -WhatIf`.',
            showMsg: 'It ran, but it didn’t rehearse all three. It should say “What if” for each photo that starts with IMG.',
            sol: PS2_R2 },
          { t: 'code', asScript: true, carry: true, setup: PS2_PICS + '\n@script rename.ps1', show: true, say: true, q: 'Stage 3. Do it for real, and count as you go.',
            md: '- Set `$count` to 0 before the loop, and add 1 for each photo you rename.\n- Take `-WhatIf` out.\n- After the loop, show: Renamed 3 photos', starter: PS2_R2,
            must: [[/\$count\s*(\+\+|\+=|=\s*\$count\s*\+)/i, 'Add 1 to `$count` inside the `if`, with `$count++`, each time a photo is renamed.'], [/\$count\s*=\s*0/i, 'Set `$count` to 0 before the loop starts.']],
            nudge: '`$count++` adds one. It goes on the line after `Rename-Item`.',
            hint: '`$count = 0` above the loop, `$count++` after `Rename-Item $f.FullName $new`, and `"Renamed $count photos"` as the last line.',
            showMsg: 'The photos have their new names. Now show: Renamed 3 photos',
            sol: PS2_R2.replace('foreach', '$count = 0\nforeach').replace(' -WhatIf', '\n    $count++') + '\n"Renamed $count photos"',
            why: 'With the year first, sorting by name puts them in order of date. Run it again and it says 0, because nothing starts with IMG any more: a script that’s safe to run twice is a good one to have.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'ps8', title: 'When it goes wrong',
    lessons: [
      {
        id: 'ps8l1', title: 'Read errors, and catch them', blurb: 'What the red text says, and try and catch',
        steps: [
          { t: 'learn', h: 'What the red text says', oops: true,
            md: 'The first line is the one that matters: what couldn’t be done, and why. `At line` says where, and the `~~~` marks the part it means.\n\nThe rest is for looking it up. Read the first line slowly before you change anything.',
            code: 'Get-Content Documents\\rota.txt' },
          { t: 'learn', h: 'In a script, it says which line', oops: true,
            md: 'This time it names the file, the line and the character. Look at what happens next, though: the script carries on, and says that all is well.\n\nMost cmdlets’ errors don’t stop a script. You have to decide what should happen.',
            setup: '@text save.ps1 | # save.ps1\\nCopy-Item rota.txt Documents\\n"All saved"\n@policy RemoteSigned', code: '.\\save.ps1' },
          { t: 'choice', q: 'An error ends with `At C:\\Users\\Sam\\tidy.ps1:14 char:3`. Where do you look first?',
            opts: ['Line 14 of tidy.ps1, a little way in from the left', 'Line 3 of tidy.ps1, at the fourteenth character', 'The third script that Sam ran, at about line 14', 'Line 14 of what you typed, not of any script'], a: 0,
            why: 'The number after the file’s name is the line. `char:3` is how far along it starts, which is often after two spaces.' },
          { t: 'learn', h: 'Try, and catch', fig: 'ps-try',
            md: 'PowerShell runs what’s in `try`. If something there fails, it leaves at once and runs what’s in `catch`. If nothing fails, `catch` is skipped.\n\n`-ErrorAction Stop` is what makes a cmdlet’s error count. Without it, the error is shown and `catch` never hears about it.',
            code: 'try {\n  Copy-Item rota.txt Desktop -ErrorAction Stop\n  "Saved"\n} catch {\n  "That wasn\'t saved"\n}' },
          { t: 'fix', q: 'There’s no rota.txt yet, so this should say only “No rota yet”. It shows red text instead. Mend it.', show: true, say: true,
            starter: 'try {\n  Get-Content rota.txt\n} catch {\n  "No rota yet"\n}',
            must: [[/try\s*\{/i, 'Keep `try` and `catch`. They only need one more thing on the line that fails.']],
            hint: 'Put `-ErrorAction Stop` on the end of the `Get-Content` line.',
            sol: 'try {\n  Get-Content rota.txt -ErrorAction Stop\n} catch {\n  "No rota yet"\n}' },
          { t: 'learn', h: 'Say what went wrong',
            md: 'Inside `catch`, `$_` is the error. Its message is the first line of the red text, without the rest, and it’s in `$_.Exception.Message`.\n\nPass it on. “It didn’t work” is no help to whoever has to put it right.',
            code: 'try {\n  Get-Item rota.txt -ErrorAction Stop\n} catch {\n  "Stopped: $($_.Exception.Message)"\n}' },
          { t: 'order', q: 'Put these in order, to read a list and say why if it can’t be read',
            lines: ['try {', '  Get-Content list.txt -ErrorAction Stop', '} catch {', '  "Can\'t read it: $($_.Exception.Message)"', '}'],
            why: 'What might fail goes in `try`, and what to do about it goes in `catch`.' },
          { t: 'choice', q: 'A script has `catch { }`, with nothing inside. What’s wrong with that?',
            opts: ['When something fails, nobody finds out that it did', 'PowerShell won’t run it, as the brackets can’t be empty', 'The script stops there, whether or not anything failed', 'The error is shown twice: once in red, and once in white'], a: 0,
            why: 'It runs, and hides every error. That feels tidy until the day the files aren’t there. If you catch an error, say so or deal with it.' },
          { t: 'code', asScript: true, setup: '@script today.ps1', show: true, say: true, q: 'Write today.ps1, which shows today’s list, or says that there isn’t one.',
            md: '- Try to read list.txt, which is in this folder on some days and not on others.\n- If it can’t be read, show: No list today\n\nIt isn’t there now, so you’ll see the message. Loop also tries your script on a day when it is.', starter: '# today.ps1\n',
            must: [[/try\s*\{/i, 'Put the line that might fail inside `try { }`.'], [/-ea\b|-erroraction|\$erroractionpreference/i, 'Put `-ErrorAction Stop` on `Get-Content`, or `catch` won’t hear about the error.']],
            also: [['Set-Content list.txt "Ring the plumber"; .\\today.ps1', 'With no list, it’s right. When list.txt is there, it should show what’s in it, and nothing else.']],
            hint: '`try {`, `Get-Content list.txt -ErrorAction Stop`, `} catch {`, `"No list today"`, `}`.',
            sol: '# today.ps1\ntry {\n  Get-Content list.txt -ErrorAction Stop\n} catch {\n  "No list today"\n}' }
        ]
      },
      {
        id: 'ps8l2', title: 'Scripts you can trust', blurb: 'Check first, carry on, clean up, and write it down',
        steps: [
          { t: 'learn', h: 'Check before you start', oops: true,
            md: 'If a script can’t do its job, it should say so and stop, before it does half of it. `throw` stops everything, with an error in your own words.\n\nHere someone has mistyped the folder.',
            setup: '@files\n@text count.ps1 | # count.ps1\\nparam($Folder)\\nif (-not (Test-Path $Folder)) {\\n  throw "There\'s no folder called $Folder"\\n}\\n$n = (Get-ChildItem $Folder).Count\\n"$n things in $Folder"\n@policy RemoteSigned', code: '.\\count.ps1 Dowloads' },
          { t: 'learn', h: 'Or carry on, and say so',
            md: 'When there are many things to do, one failure needn’t stop the rest. Put `try` inside the loop, and it moves on to the next.\n\n`Write-Warning` shows a message in yellow with WARNING in front, so that it isn’t lost among the others.',
            setup: '@cd C:\\Users\\Sam\\Documents', code: '$list = "notes.txt", "rota.txt", "budget.xlsx"\nforeach ($n in $list) {\n  try {\n    $f = Get-Item $n -ErrorAction Stop\n    "$n is $($f.Length) bytes"\n  } catch {\n    Write-Warning "$n is missing"\n  }\n}' },
          { t: 'choice', q: 'A script copies 200 photos, one at a time. Photo 12 can’t be read. What’s most useful?',
            opts: ['Copy the other 199, and name the one that was missed', 'Stop at photo 12, and leave the others where they are', 'Copy the other 199, and say that all 200 were copied', 'Go back to photo 1, and try again until all 200 work'], a: 0,
            why: 'The rest are fine, so get them done, and be exact about what wasn’t. Stopping makes sense when each step depends on the one before.' },
          { t: 'code', asScript: true, setup: '@files\n@script sizes.ps1', show: true, say: true, q: 'Mend sizes.ps1. One of its three files isn’t there, and it should warn about that one and carry on.',
            md: 'The script gives each file’s size in megabytes. At the moment it shows red text for the missing one, and then a line that makes no sense.\n\nFor the missing file, use `Write-Warning` to say: Missing: tent.jpg', starter: '# sizes.ps1\n$names = "beach-01.jpg", "tent.jpg", "beach-02.jpg"\nforeach ($n in $names) {\n  $f = Get-Item Downloads\\$n\n  "$n $([int]($f.Length / 1MB)) MB"\n}',
            must: [[/write-warning/i, 'Say it with `Write-Warning`, so that it stands out.']],
            nudge: 'Put the two lines inside the loop in `try`, and the warning in `catch`. The cmdlet that can fail is `Get-Item`.',
            hint: '`try {`, then the two lines with `-ErrorAction Stop` on the end of the first, `} catch {`, `Write-Warning "Missing: $n"`, `}`.',
            sol: '# sizes.ps1\n$names = "beach-01.jpg", "tent.jpg", "beach-02.jpg"\nforeach ($n in $names) {\n  try {\n    $f = Get-Item Downloads\\$n -ErrorAction Stop\n    "$n $([int]($f.Length / 1MB)) MB"\n  } catch {\n    Write-Warning "Missing: $n"\n  }\n}' },
          { t: 'learn', h: 'Whatever happens, do this',
            md: '`finally` runs at the end, whether it worked or not. It’s the place to clear up: delete a temporary file, or close what was opened.',
            code: 'Set-Content temp.txt "working"\ntry {\n  Copy-Item rota.txt Desktop -ErrorAction Stop\n} catch {\n  "Not copied"\n} finally {\n  Remove-Item temp.txt\n  "Cleared up"\n}\nTest-Path temp.txt' },
          { t: 'learn', h: 'Write it down',
            md: 'If a script runs while nobody’s watching, its messages are gone by morning. A log is a file it adds a line to each time, with the date and time first.\n\n`MM` is the month and `mm` is minutes. `HH` is the hour out of 24.',
            code: '$when = Get-Date -Format "yyyy-MM-dd HH:mm"\nAdd-Content log.txt "$when Started"\nAdd-Content log.txt "$when Copied 12 files"\nGet-Content log.txt' },
          { t: 'code', asScript: true, setup: '@script log.ps1', show: true, q: 'Write `Write-Log`, a function that adds a line to log.txt with the date and time in front.',
            md: '- It’s given `$Text`.\n- The date and time look like `2026-12-09 09:14`, then there’s a space, then the text.\n\nUse it twice, to log Started and then Finished. Then show log.txt.', starter: '# log.ps1\n',
            must: [[/function\s+write-log/i, 'Call the function `Write-Log`.'], [/get-date|\[datetime\]/i, 'Get the date and time from the PC, with `Get-Date`.']],
            also: [[PS2_LOAD('log') + 'Write-Log "Extra"; Get-Content log.txt -Tail 1', 'Started and Finished are right, but `Write-Log "Extra"` should add a line that ends with Extra. Use `$Text` in the function.']],
            nudge: '`Get-Date -Format "yyyy-MM-dd HH:mm"` gives the first part. `Add-Content` puts a line on the end of a file.',
            hint: 'Inside the function: `param($Text)`, `$when = Get-Date -Format "yyyy-MM-dd HH:mm"`, `Add-Content log.txt "$when $Text"`. Then `Write-Log "Started"`, `Write-Log "Finished"` and `Get-Content log.txt`.',
            sol: '# log.ps1\nfunction Write-Log {\n  param($Text)\n  $when = Get-Date -Format "yyyy-MM-dd HH:mm"\n  Add-Content log.txt "$when $Text"\n}\nWrite-Log "Started"\nWrite-Log "Finished"\nGet-Content log.txt' },
          { t: 'choice', q: 'Which of these lines in a log would help most, a week later?',
            opts: ['`2026-12-09 02:00 Missed rota.xlsx: it does not exist`', '`ERROR ERROR ERROR: something went badly wrong at night`', '`Wednesday: one of the files was not copied by the script`', '`2026-12-09 02:00 The script ran, with some problems in it`'], a: 0,
            why: 'It says when, which file, and why. Each of the others leaves you with a question you can no longer answer.' }
        ]
      },
      {
        id: 'ps8l3', title: 'Build: a backup that tells the truth', blurb: 'It copies what it can, and says what it couldn’t', build: true,
        steps: [
          { t: 'learn', h: 'The worst kind of backup',
            md: 'The worst backup is one that says it worked when it didn’t. You’ll write backup.ps1, which copies three files from Documents into a folder called Backup, and is honest about how it went.\n\nOne of the three, rota.xlsx, isn’t there. Someone moved it, as people do.',
            setup: '@cd C:\\Users\\Sam\\Documents', code: 'Get-ChildItem' },
          { t: 'code', asScript: true, setup: '@cd C:\\Users\\Sam\\Documents\n@script backup.ps1', show: true, say: true, q: 'Stage 1. Copy each file, and carry on past the one that’s missing.',
            md: 'The list and the folder are done for you. Add a loop that:\n\n- tries to copy the file into Backup, and shows a line such as: Copied report.docx\n- warns if it can’t: Missed rota.xlsx', starter: PS2_B0,
            must: [[/try\s*\{/i, 'Put the copy inside `try { }`, in the loop.'], [/-ea\b|-erroraction|\$erroractionpreference/i, 'Put `-ErrorAction Stop` on `Copy-Item`. Without it, the script says Copied for a file that wasn’t.'], [/write-warning/i, 'Say what was missed with `Write-Warning`.']],
            nudge: 'The line that says Copied goes inside `try`, after the copy. If the copy fails, it’s never reached.',
            hint: '`foreach ($f in $files) {`, `try {`, `Copy-Item $f Backup -ErrorAction Stop`, `"Copied $f"`, `} catch {`, `Write-Warning "Missed $f"`, `}`, `}`.',
            showMsg: 'It ran, but the lines aren’t quite right. It should say Copied report.docx, then warn: Missed rota.xlsx, then say Copied budget.xlsx.',
            sol: PS2_B1 },
          { t: 'code', asScript: true, carry: true, setup: '@cd C:\\Users\\Sam\\Documents\n@script backup.ps1', show: true, say: true, q: 'Stage 2. Count what worked, and finish with the result.',
            md: '- Start `$ok` at 0, and add 1 after each copy that worked.\n- Put a sentence in `$result`, and show it as the last line: Backed up 2 of 3 files', starter: PS2_B1,
            must: [[/\$ok\s*(\+\+|\+=|=\s*\$ok\s*\+)/i, 'Add 1 to `$ok` inside `try`, after the copy, with `$ok++`.'], [/\$files\.count|\$files\s*\|\s*measure/i, 'Get the 3 from the list, with `$files.Count`, so that it’s right when the list changes.'], [/\$result\s*=/i, 'Put the sentence in `$result` first. The next stage writes it in a log.']],
            nudge: '`$ok++` has to come after the line that might fail. Inside quotes, `$files.Count` needs `$( )`.',
            hint: '`$ok = 0` above the loop, `$ok++` after `"Copied $f"`, and at the end `$result = "Backed up $ok of $($files.Count) files"`, then `$result`.',
            showMsg: 'It ran, but the last line isn’t quite right. It should be: Backed up 2 of 3 files',
            sol: PS2_B2 },
          { t: 'code', asScript: true, carry: true, setup: '@cd C:\\Users\\Sam\\Documents\n@script backup.ps1', show: true, say: true, q: 'Stage 3. Keep a log, and make it plain whether all is well.',
            md: '- Add `$result` to backup.log, with the date and time in front, like `2026-12-09 09:14`.\n- If `$ok` is less than the number of files, show: Look at the warnings\n- Otherwise, show: All safe', starter: PS2_B2,
            must: [[/add-content|>>|out-file[^\n]*-append/i, 'Add the line to the end of backup.log with `Add-Content`, so that yesterday’s is still there.'], [/\bif\s*\([^\n]*\$ok/i, 'Compare `$ok` with `$files.Count` in an `if`.']],
            also: [['Set-Content rota.xlsx "x"; .\\backup.ps1', 'With a file missing, it’s right. When all three are there, it should end with: All safe']],
            nudge: '`$when = Get-Date -Format "yyyy-MM-dd HH:mm"` gives the first part of the line. `-lt` means less than.',
            hint: '`$when = Get-Date -Format "yyyy-MM-dd HH:mm"`, `Add-Content backup.log "$when $result"`, then `if ($ok -lt $files.Count) {`, `"Look at the warnings"`, `} else {`, `"All safe"`, `}`.',
            showMsg: 'The log’s written. Now finish with: Look at the warnings',
            sol: PS2_B2 + '\n$when = Get-Date -Format "yyyy-MM-dd HH:mm"\nAdd-Content backup.log "$when $result"\nif ($ok -lt $files.Count) {\n  "Look at the warnings"\n} else {\n  "All safe"\n}',
            why: 'That completes Level 2. Your scripts take settings, read data, find what they need in text, and tell the truth about how it went. That’s the difference between a script that works for you today and one that other people can rely on.' }
        ]
      }
    ]
  }
);
