/* PowerShell, Level 3 (units ps9 to ps12): tools other people can trust. Functions with rules for what they're given, -Verbose and help
   of their own; functions that take what comes down the pipe, and rehearse with -WhatIf; dates, and scripts that run on a schedule; and
   modules. On the same practice PC (language `ps`, sim-win.js).
   A set-up of @script Name.psm1 puts a module in the editor: Run saves it, imports it, and then runs the command after its name.
   Scheduled tasks here really run their script, out of sight, in C:\Windows\System32 unless they're told otherwise.
   PS3_TEXT makes a file for a set-up. PS3_TASK puts a script on the schedule, every evening at six. */
var PS3_TEXT = function (name, code) { return '@text ' + name + ' | ' + code.replace(/\n/g, '\\n'); };
var PS3_TASK = function (task, file) { return 'Register-ScheduledTask "' + task + '" -Action (New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -File C:\\Users\\Sam\\' + file + '") -Trigger (New-ScheduledTaskTrigger -Daily -At 6pm) | Out-Null'; };
var PS3_LOAD = function (name) { return '. .\\' + name + '.ps1 | Out-Null; '; };
var PS3_HOME = 'New-Item -ItemType Directory Documents\\WindowsPowerShell\\Modules\\SamTools | Out-Null';
var PS3_SHARE = 'function Get-Share {\n  [CmdletBinding()]\n  param(\n    [Parameter(Mandatory)]$Total,\n    $People = 2\n  )\n  $Total / $People\n}';
var PS3_DIARY = '# diary.ps1\n$line = "Ran at $(Get-Date -Format HH:mm)"\nAdd-Content diary.txt $line';
var PS3_SAM = '# SamTools.psm1\nfunction Format-Size {\n  param($Bytes)\n  if ($Bytes -ge 1MB) {\n    "$([math]::Round($Bytes / 1MB, 1)) MB"\n  } else {\n    "$([math]::Round($Bytes / 1KB, 1)) KB"\n  }\n}\nfunction Get-Size {\n  param($Path)\n  Format-Size (Get-Item $Path).Length\n}';
var PS3_SAM2 = PS3_SAM + '\nExport-ModuleMember -Function Get-Size';
/* the builds, a stage at a time */
var PS3_M_BODY = '  $m = $files | Measure-Object Length -Sum\n  $by = @{ KB = 1KB; MB = 1MB; GB = 1GB }\n  $size = $m.Sum / $by[$Unit]\n  [PSCustomObject]@{\n    Folder = $Path\n    Files  = $files.Count\n    Size   = [math]::Round($size, 1)\n  }\n}\n';
var PS3_M0 = '# measure.ps1\nfunction Measure-Folder {\n  param($Path, $Unit = "MB")\n  $files = Get-ChildItem $Path -File\n' + PS3_M_BODY + 'Measure-Folder Downloads';
var PS3_M_PARAM = '  [CmdletBinding()]\n  param(\n    [Parameter(Mandatory)]$Path,\n    [ValidateSet("KB", "MB", "GB")]\n    $Unit = "MB",\n    [switch]$Recurse\n  )\n';
var PS3_M_GET = '  $files = Get-ChildItem $Path -File -Recurse:$Recurse\n';
var PS3_M1 = '# measure.ps1\nfunction Measure-Folder {\n' + PS3_M_PARAM + PS3_M_GET + PS3_M_BODY + 'Measure-Folder Downloads -Unit GB';
var PS3_M_SAY = '  if (-not (Test-Path $Path)) {\n    Write-Error "No folder called $Path"\n    return\n  }\n  Write-Verbose "Looking in $Path"\n' + PS3_M_GET + '  Write-Verbose "Found $($files.Count) files"\n';
var PS3_M2 = '# measure.ps1\nfunction Measure-Folder {\n' + PS3_M_PARAM + PS3_M_SAY + PS3_M_BODY + 'Measure-Folder Downloads -Unit GB -Verbose';
var PS3_M3 = PS3_M2.replace('function Measure-Folder {\n', 'function Measure-Folder {\n<#\n.SYNOPSIS\nCounts a folder\'s files, and adds up their sizes.\n.PARAMETER Unit\nKB, MB or GB. It\'s MB if you don\'t say.\n.EXAMPLE\nMeasure-Folder Downloads -Unit GB\n#>\n');
var PS3_A0 = '# archive.ps1\n';
var PS3_A1 = PS3_A0 + 'function Move-ToArchive {\n  param(\n    [Parameter(ValueFromPipeline)]$File,\n    $To = "Archive"\n  )\n  begin {\n    if (-not (Test-Path $To)) {\n      New-Item -ItemType Directory $To | Out-Null\n    }\n  }\n  process {\n    Move-Item $File.FullName $To\n    "Moved $($File.Name)"\n  }\n}\nGet-ChildItem Downloads\\*.pdf | Move-ToArchive';
var PS3_A2 = PS3_A1.replace('  param(\n', '  [CmdletBinding(SupportsShouldProcess)]\n  param(\n').replace('    Move-Item $File.FullName $To\n    "Moved $($File.Name)"\n', '    if ($PSCmdlet.ShouldProcess($File.Name, "Archive")) {\n      Move-Item $File.FullName $To\n      "Moved $($File.Name)"\n    }\n') + ' -WhatIf';
var PS3_A3 = PS3_A2.replace('  begin {\n', '  begin {\n    $count = 0\n').replace('      "Moved $($File.Name)"\n    }\n  }\n', '      "Moved $($File.Name)"\n      $count++\n    }\n  }\n  end {\n    "$count moved to $To"\n  }\n');
var PS3_K0 = '# backup.ps1\n$from = "$PSScriptRoot\\Documents"\n$day = Get-Date -Format "yyyy-MM-dd"\n';
var PS3_K1 = PS3_K0 + '$to = "$PSScriptRoot\\Backup\\$day"\nNew-Item -ItemType Directory $to -Force |\n  Out-Null\nCopy-Item $from\\* $to -Recurse -Force';
var PS3_K_OLD = '\n$limit = (Get-Date).AddDays(-14)\n$old = $limit.ToString("yyyy-MM-dd")\nGet-ChildItem $PSScriptRoot\\Backup -Directory |\n  Where-Object Name -lt $old |\n  Remove-Item -Recurse';
var PS3_K2 = PS3_K1 + PS3_K_OLD;
var PS3_K3 = PS3_K2.replace('# backup.ps1\n', '# backup.ps1\nparam([switch]$Install)\nif ($Install) {\n  $run = @{\n    Execute  = "powershell.exe"\n    Argument = "-NoProfile -File $PSCommandPath"\n  }\n  $task = @{\n    TaskName = "Evening backup"\n    Action   = New-ScheduledTaskAction @run\n    Trigger  = New-ScheduledTaskTrigger -Daily -At 6pm\n  }\n  Register-ScheduledTask @task\n  return\n}\n');
var PS3_KSET = '@file Documents\\report.docx 24576\nforeach ($d in "2026-11-14", "2026-11-24", "2026-11-25", "2026-12-08") { New-Item -ItemType Directory Backup\\$d -Force | Out-Null; Copy-Item Documents\\report.docx Backup\\$d }';
var PS3_T_SIZE = '# SamTools.psm1\nfunction Format-Size {\n  param($Bytes)\n  if ($Bytes -ge 1GB) {\n    "$([math]::Round($Bytes / 1GB, 1)) GB"\n  } else {\n    "$([math]::Round($Bytes / 1MB, 1)) MB"\n  }\n}\n';
var PS3_T_MEAS = 'function Measure-Folder {\n  [CmdletBinding()]\n  param([Parameter(Mandatory)]$Path)\n  $m = Get-ChildItem $Path -File |\n    Measure-Object Length -Sum\n  [PSCustomObject]@{\n    Files = $m.Count\n    Size  = Format-Size $m.Sum\n  }\n}\n';
var PS3_T_OLD = 'function Get-OldFile {\n  [CmdletBinding()]\n  param(\n    [Parameter(Mandatory)]$Path,\n    [ValidateRange(1, 3650)]$Days = 90\n  )\n  $limit = (Get-Date).AddDays(-$Days)\n  Get-ChildItem $Path -File |\n    Where-Object LastWriteTime -lt $limit\n}\n';
var PS3_T_CLEAR = 'function Clear-OldFile {\n  [CmdletBinding(SupportsShouldProcess)]\n  param([Parameter(ValueFromPipeline)]$File)\n  begin { $freed = 0 }\n  process {\n    if ($PSCmdlet.ShouldProcess($File.Name, "Delete")) {\n      Remove-Item $File.FullName\n      $freed += $File.Length\n    }\n  }\n  end { "Freed $(Format-Size $freed)" }\n}\n';
var PS3_T1 = PS3_T_SIZE + PS3_T_MEAS + 'Export-ModuleMember -Function Measure-Folder';
var PS3_T2 = PS3_T_SIZE + PS3_T_MEAS + PS3_T_OLD + 'Export-ModuleMember -Function Measure-Folder,\n  Get-OldFile';
var PS3_T3 = PS3_T_SIZE + PS3_T_MEAS + PS3_T_OLD + PS3_T_CLEAR + 'Export-ModuleMember -Function Measure-Folder,\n  Get-OldFile, Clear-OldFile';
var PS3_TSET = function (cmd) { return '@files\n@policy RemoteSigned\n' + PS3_HOME + '\n@cd C:\\Users\\Sam\\Documents\\WindowsPowerShell\\Modules\\SamTools\n@script SamTools.psm1 ' + cmd; };
COURSE_PS.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'ps9', title: 'Hard to get wrong',
    lessons: [
      {
        id: 'ps9l1', title: 'Rules for what it’s given', blurb: 'Settings that are required, limited, or simply on or off',
        steps: [
          { t: 'learn', h: 'A wrong answer that looks right',
            md: 'Here’s Get-Share again, and somebody forgets the total. PowerShell doesn’t complain. A missing value counts as nothing, and nothing shared by two is 0.\n\nA tool that other people use should refuse to guess.',
            code: 'function Get-Share {\n  param($Total, $People = 2)\n  $Total / $People\n}\nGet-Share' },
          { t: 'learn', h: 'It has to be given', fig: 'ps-gate',
            md: '`[Parameter(Mandatory)]` in front of a setting means the function won’t start without it. PowerShell asks for it instead. Here, the last line you see typed is the answer: 60.\n\n`[CmdletBinding()]` says that this function should be treated like a cmdlet. The next lesson shows what that gives you.',
            code: PS3_SHARE + '\nGet-Share\n60' },
          { t: 'choice', q: 'A function empties whichever folder it’s given. Why make `$Folder` mandatory, rather than give it a default of `"Downloads"`?',
            opts: ['Nobody can empty a folder they didn’t name themselves', 'A default would be ignored when the function deletes', 'Mandatory settings are checked for spelling mistakes', 'The function can only be given one folder each time'], a: 0,
            why: 'A default is a guess at what was meant. That’s kind when the answer is only shown on the screen, and dangerous when files are deleted.' },
          { t: 'learn', h: 'Only these will do', oops: true,
            md: '`[ValidateSet( )]` lists the values that are allowed. Anything else is refused before the first line runs, and the message says what would have worked.\n\nIt helps people type, too: after `-Theme`, the Tab key goes through the list.',
            code: 'function Set-Theme {\n  param(\n    [ValidateSet("Light", "Dark")]$Theme\n  )\n  "The theme is now $Theme"\n}\nSet-Theme Dark\nSet-Theme Drak' },
          { t: 'fix', q: '`Set-Theme Dark` should work, and it’s refused. Mend the list.', show: true, say: true,
            starter: 'function Set-Theme {\n  param(\n    [ValidateSet("Light, Dark")]$Theme\n  )\n  "The theme is now $Theme"\n}\nSet-Theme Dark',
            must: [[/validateset/i, 'Keep `[ValidateSet( )]`, so that a wrong word is still refused.']],
            hint: 'At the moment there’s one value in the list, and it’s the whole of “Light, Dark”. Each value needs quotes of its own.',
            sol: 'function Set-Theme {\n  param(\n    [ValidateSet("Light", "Dark")]$Theme\n  )\n  "The theme is now $Theme"\n}\nSet-Theme Dark' },
          { t: 'blank', q: 'Let `$People` be a whole number from 1 to 20', code: 'param(\n  [Parameter(Mandatory)]$Total,\n  [___(1, 20)][___]$People = 2\n)', gaps: ['ValidateRange', 'int'],
            opts: ['ValidateRange', 'int', 'ValidateSet', 'Mandatory', 'string'],
            why: '`[ValidateRange(1, 20)]` gives the lowest and the highest. With `ValidateSet`, only 1 and 20 themselves would do.' },
          { t: 'learn', h: 'On, or off',
            md: 'A `[switch]` is a setting with nothing after it, like `-Recurse` on `Get-ChildItem`. It’s off unless you give it, and inside the function you ask with `if`.',
            code: 'function Get-Share {\n  param($Total, $People = 2, [switch]$Round)\n  $share = $Total / $People\n  if ($Round) {\n    [math]::Round($share)\n  } else {\n    $share\n  }\n}\nGet-Share 50 3\nGet-Share 50 3 -Round' },
          { t: 'choice', q: 'Which setting should be a `[switch]`?',
            opts: ['Whether to look in the folders inside as well', 'Which folder on the PC it should be looking in', 'How many of the biggest files it should show', 'What the new file it makes should be called'], a: 0,
            why: 'A switch answers a yes or no question. A folder, a number and a name each need a value.' },
          { t: 'code', asScript: true, setup: '@files\n@script big.ps1', show: true, q: 'Give `Get-BigFile` proper settings. Its last line already does the work.',
            md: '- `$Folder` has to be given.\n- `$MB` is a whole number from 1 to 10000, and it’s 100 if nobody says.\n- `$NamesOnly` is a switch. With it, the function hands back only the names.\n\nUse it on Downloads, with `-NamesOnly`.', starter: '# big.ps1\nfunction Get-BigFile {\n  [CmdletBinding()]\n  param($Folder, $MB)\n  $files = Get-ChildItem $Folder -File |\n    Where-Object Length -gt ($MB * 1MB)\n  $files\n}\n',
            must: [[/mandatory/i, 'Put `[Parameter(Mandatory)]` in front of `$Folder`.'], [/validaterange\s*\(\s*1\s*,\s*10000\s*\)/i, 'Put `[ValidateRange(1, 10000)]` in front of `$MB`.'], [/\[switch\]\s*\$namesonly/i, 'Make `$NamesOnly` a `[switch]`.']],
            also: [[PS3_LOAD('big') + 'Get-BigFile', '`Get-BigFile` with nothing after it should ask for `Folder`, and for nothing else.'], [PS3_LOAD('big') + '(Get-BigFile Downloads).LastWriteTime', '`Get-BigFile Downloads`, without `-NamesOnly`, should hand back the files themselves.'], [PS3_LOAD('big') + 'Get-BigFile Downloads -MB 2000 -NamesOnly', '`Get-BigFile Downloads -MB 2000 -NamesOnly` should show only Windows11.iso.'], [PS3_LOAD('big') + 'Get-BigFile Downloads 80 -NamesOnly', '`Get-BigFile Downloads 80` should use 80 for `$MB`. Put `$MB` second in `param`.']],
            nudge: 'Write each setting on a line of its own, with a comma between. What’s in square brackets goes in front of the name.',
            hint: '`[Parameter(Mandatory)]$Folder,` then `[ValidateRange(1, 10000)][int]$MB = 100,` then `[switch]$NamesOnly`. At the end, `if ($NamesOnly) { $files.Name } else { $files }`.',
            sol: '# big.ps1\nfunction Get-BigFile {\n  [CmdletBinding()]\n  param(\n    [Parameter(Mandatory)]$Folder,\n    [ValidateRange(1, 10000)][int]$MB = 100,\n    [switch]$NamesOnly\n  )\n  $files = Get-ChildItem $Folder -File |\n    Where-Object Length -gt ($MB * 1MB)\n  if ($NamesOnly) {\n    $files.Name\n  } else {\n    $files\n  }\n}\nGet-BigFile Downloads -NamesOnly' }
        ]
      },
      {
        id: 'ps9l2', title: 'Say what it’s doing', blurb: 'Detail for whoever asks, errors that fit, and help of its own',
        steps: [
          { t: 'learn', h: 'Quiet, unless you ask',
            md: '`Write-Verbose` is a message that nobody sees until they want it. Run the function as usual, and there’s only the answer. Add `-Verbose`, and it says what it’s up to.\n\nYou didn’t have to write a `-Verbose` setting. `[CmdletBinding()]` gives you that.',
            setup: '@files', code: 'function Get-FolderSize {\n  [CmdletBinding()]\n  param($Folder)\n  Write-Verbose "Looking in $Folder"\n  $m = Get-ChildItem $Folder -File |\n    Measure-Object Length -Sum\n  Write-Verbose "Found $($m.Count) files"\n  [math]::Round($m.Sum / 1MB, 1)\n}\nGet-FolderSize Downloads\nGet-FolderSize Downloads -Verbose' },
          { t: 'choice', q: 'Why not just write `"Looking in $Folder"` on a line of its own?',
            opts: ['It would be part of the answer, and `$size` would hold it too', 'It would be shown in red, as if something had gone wrong', 'It would stop the function before it had measured anything', 'It would only be shown the first time the function was used'], a: 0,
            why: 'Text on its own is handed back with everything else. `$size = Get-FolderSize Downloads` would then hold a sentence and a number, and `$size + 1` wouldn’t work.' },
          { t: 'learn', h: 'An error that lets the rest carry on', oops: true,
            md: '`Write-Error` shows an error of your own, in red, and carries on. It suits a function that’s given several things, when one of them is wrong.',
            setup: '@files', code: 'function Get-Age {\n  [CmdletBinding()]\n  param($Path)\n  foreach ($p in $Path) {\n    if (Test-Path $p) {\n      (Get-Item $p).LastWriteTime\n    } else {\n      Write-Error "No file called $p"\n    }\n  }\n}\nGet-Age rota.txt, Documents\\notes.txt' },
          { t: 'learn', h: 'Or one that stops everything',
            md: 'You’ve met `throw`, which ends the function there and then. It suits a problem that makes the rest pointless.\n\nEither way, whoever uses your function can choose. With `-ErrorAction Stop` after it, even a `Write-Error` can be caught.',
            code: 'function Get-Age {\n  [CmdletBinding()]\n  param($Path)\n  if (-not (Test-Path $Path)) {\n    Write-Error "No file called $Path"\n    return\n  }\n  (Get-Item $Path).LastWriteTime\n}\ntry {\n  Get-Age rota.txt -ErrorAction Stop\n} catch {\n  "Caught: $($_.Exception.Message)"\n}' },
          { t: 'choice', q: 'A function resizes 200 photos, and photo 12 is damaged. What should it do about that one?',
            opts: ['`Write-Error`, naming the photo, then go on to the next', '`throw`, so that no more photos are resized after it', '`Write-Verbose`, so that the screen isn’t full of errors', 'Nothing, as the other 199 photos will be all right'], a: 0,
            why: 'The other 188 are still worth doing, and somebody has to know about photo 12. With `Write-Verbose`, only a person who asked for detail would ever find out.' },
          { t: 'learn', h: 'Help of its own',
            md: 'Put a comment at the top of the function, between `<#` and `#>`, with these names in it. `Get-Help` then treats your function like any cmdlet.\n\nThe names start with a dot, and each has a line to itself. One misspelt name, and PowerShell ignores the whole comment.',
            code: 'function Get-Share {\n<#\n.SYNOPSIS\nShares a bill between people.\n.PARAMETER People\nHow many are paying. 2 if you don\'t say.\n.EXAMPLE\nGet-Share 60 4\n#>\n  param($Total, $People = 2)\n  $Total / $People\n}\nGet-Help Get-Share' },
          { t: 'learn', h: 'The part people read first',
            md: 'Most people skip to the examples, as you did in Level 1. Give at least one that they could copy and run.\n\nThe help also travels with the function. Copy the file to another PC, and it’s there too.',
            code: 'function Get-Share {\n<#\n.SYNOPSIS\nShares a bill between people.\n.EXAMPLE\nGet-Share 60 4\n\nShares 60 between four people.\n#>\n  param($Total, $People = 2)\n  $Total / $People\n}\nGet-Help Get-Share -Examples' },
          { t: 'type', q: 'In the comment, which name comes before the one line that says what the function is for? Type it, with its dot.', answers: ['.SYNOPSIS'],
            why: '`.SYNOPSIS` is the one-line summary, and `.EXAMPLE` shows it being used. A longer explanation can go under `.DESCRIPTION`.' },
          { t: 'code', asScript: true, setup: '@files\n@script words.ps1', show: true, q: 'Finish `Get-WordCount`, so that it could be given to somebody else.',
            md: '- For each file it reads, add the detail: Reading Documents\\notes.txt. It should only show with `-Verbose`.\n- For a file that isn’t there, show an error, such as: No file called rota.txt. Then go on to the next.\n- Give it help, with the one-line summary: Counts the words in a text file.', starter: '# words.ps1\nfunction Get-WordCount {\n  param($Path)\n  foreach ($p in $Path) {\n    (Get-Content $p | Measure-Object -Word).Words\n  }\n}\nGet-WordCount Documents\\notes.txt',
            must: [[/cmdletbinding/i, 'Put `[CmdletBinding()]` above `param`, so that `-Verbose` works.'], [/write-verbose/i, 'Use `Write-Verbose` for the detail.'], [/write-error/i, 'Use `Write-Error` for a file that isn’t there. `throw` would stop at the first one.']],
            also: [[PS3_LOAD('words') + 'Get-WordCount Documents\\notes.txt', 'Without `-Verbose`, it should show the number and nothing else.'], [PS3_LOAD('words') + 'Get-WordCount Documents\\notes.txt -Verbose', 'With `-Verbose`, it should say: Reading Documents\\notes.txt. Then the number.'], [PS3_LOAD('words') + 'Get-WordCount rota.txt, Documents\\notes.txt', 'Given rota.txt and notes.txt, it should show the error: No file called rota.txt. Then it should count the words in notes.txt.'], [PS3_LOAD('words') + '(Get-Help Get-WordCount).Synopsis', 'The help isn’t right yet. Under `.SYNOPSIS`, on the next line, put: Counts the words in a text file.']],
            nudge: 'Inside the loop, ask `if (Test-Path $p)`. The comment goes just inside the function’s first bracket.',
            hint: '`<#`, `.SYNOPSIS`, `Counts the words in a text file.`, `#>` at the top. Then `[CmdletBinding()]`. In the loop: `if (Test-Path $p) {`, `Write-Verbose "Reading $p"`, the line that counts, `} else {`, `Write-Error "No file called $p"`, `}`.',
            sol: '# words.ps1\nfunction Get-WordCount {\n<#\n.SYNOPSIS\nCounts the words in a text file.\n.EXAMPLE\nGet-WordCount Documents\\notes.txt\n#>\n  [CmdletBinding()]\n  param($Path)\n  foreach ($p in $Path) {\n    if (Test-Path $p) {\n      Write-Verbose "Reading $p"\n      (Get-Content $p | Measure-Object -Word).Words\n    } else {\n      Write-Error "No file called $p"\n    }\n  }\n}\nGet-WordCount Documents\\notes.txt' }
        ]
      },
      {
        id: 'ps9l3', title: 'Build: a tool to share', blurb: 'From a function that works for you to one that works for anybody', build: true,
        steps: [
          { t: 'learn', h: 'It works, for the person who wrote it', oops: true,
            md: '`Measure-Folder` counts a folder’s files and adds up their sizes. Sam wrote it, and knows that `-Unit` has to be KB, MB or GB.\n\nJo doesn’t. The message Jo gets is about dividing by zero, which is true, and no help at all. You’ll make it ready to share.',
            setup: '@files', code: PS3_M0.split('\n').slice(1, -1).join('\n') + '\nMeasure-Folder Downloads\nMeasure-Folder Downloads -Unit megs' },
          { t: 'learn', h: 'Hand a switch on',
            md: 'You’ll want `-Recurse` on your own function to turn on `-Recurse` inside it. Put a colon after the cmdlet’s switch, then yours: it’s on when yours is on.\n\nThere’s no space on either side of the colon.',
            setup: '@files', code: 'function Get-FileCount {\n  param($Path, [switch]$Recurse)\n  $all = Get-ChildItem $Path -Recurse:$Recurse\n  $all.Count\n}\nGet-FileCount Documents\nGet-FileCount Documents -Recurse' },
          { t: 'code', asScript: true, setup: '@files\n@script measure.ps1', show: true, q: 'Stage 1. Put rules on its settings.',
            md: '- `$Path` has to be given.\n- `$Unit` can only be KB, MB or GB, and it’s still MB if nobody says.\n- Add a switch, `$Recurse`, that looks in the folders inside too.\n\nUse it on Downloads, in GB.', starter: PS3_M0,
            must: [[/mandatory/i, 'Put `[Parameter(Mandatory)]` in front of `$Path`.'], [/validateset/i, 'List the three units in `[ValidateSet( )]`, in front of `$Unit`.'], [/\[switch\]\s*\$recurse/i, 'Add `[switch]$Recurse` to `param`.']],
            also: [[PS3_LOAD('measure') + 'Measure-Folder', '`Measure-Folder` with nothing after it should ask for `Path`.'], [PS3_LOAD('measure') + 'Measure-Folder Documents', '`Measure-Folder Documents`, without `-Recurse`, should count only the 3 files in the folder itself, in MB.'], [PS3_LOAD('measure') + 'Measure-Folder Documents -Unit KB', '`Measure-Folder Documents -Unit KB` gives the wrong answer. The sums don’t need to change.'], [PS3_LOAD('measure') + 'try { Measure-Folder Documents -Unit megs } catch { $_.Exception.Message -match "ValidateSet" }', 'With `-Unit megs`, it should be refused before it starts. Put KB, MB and GB in `[ValidateSet( )]`, each in quotes of its own.'], [PS3_LOAD('measure') + 'Measure-Folder Documents -Recurse', 'With `-Recurse`, Documents has 5 files. Hand your switch on to `Get-ChildItem`, with `-Recurse:$Recurse`.']],
            nudge: 'Give each setting a line of its own in `param`, with commas between. Then one more thing goes on the `Get-ChildItem` line.',
            hint: '`[Parameter(Mandatory)]$Path,` then `[ValidateSet("KB", "MB", "GB")]$Unit = "MB",` then `[switch]$Recurse`. And `Get-ChildItem $Path -File -Recurse:$Recurse`. The last line is `Measure-Folder Downloads -Unit GB`.',
            sol: PS3_M1 },
          { t: 'code', asScript: true, carry: true, setup: '@files\n@script measure.ps1', show: true, say: true, q: 'Stage 2. Have it say what it’s doing, and what’s wrong.',
            md: '- If the folder isn’t there, show an error, such as: No folder called Dwonloads. Then stop.\n- With `-Verbose`, say Looking in Downloads before it looks, and Found 11 files after.\n\nRun it on Downloads, in GB, with `-Verbose`.', starter: PS3_M1,
            must: [[/write-verbose/i, 'Use `Write-Verbose` for the two messages.'], [/write-error|throw/i, 'Say what’s wrong with `Write-Error`.'], [/\s-verbose\b/i, 'Put `-Verbose` on the last line, to see the messages.']],
            also: [[PS3_LOAD('measure') + 'Measure-Folder Downloads', 'Without `-Verbose`, it should show the answer and nothing else.'], [PS3_LOAD('measure') + 'try { Measure-Folder Dwonloads -ErrorAction Stop } catch { $_.Exception.Message }', 'For a folder that isn’t there, the error should be: No folder called Dwonloads'], [PS3_LOAD('measure') + 'try { "[$(Measure-Folder Dwonloads 2>$null)]" } catch { "[]" }', 'After the error it should stop, with `return`. At the moment it goes on, and hands something back.']],
            nudge: 'Ask with `if (-not (Test-Path $Path))` before anything else. The number of files is `$($files.Count)`, inside quotes.',
            hint: 'Under `param`: `if (-not (Test-Path $Path)) {`, `Write-Error "No folder called $Path"`, `return`, `}`. Then `Write-Verbose "Looking in $Path"`, the line that fills `$files`, and `Write-Verbose "Found $($files.Count) files"`.',
            showMsg: 'It ran, but the messages aren’t quite right. They should be: Looking in Downloads, then: Found 11 files. The answer comes after.',
            sol: PS3_M2 },
          { t: 'code', asScript: true, carry: true, setup: '@files\n@script measure.ps1', q: 'Stage 3. Write its help, so that nobody has to ask Sam.',
            md: '- One line that says what it does: Counts a folder’s files, and adds up their sizes.\n- What `-Unit` can be. Name all three.\n- An example that somebody could copy.\n\nPut the comment just inside the function.', starter: PS3_M2,
            also: [[PS3_LOAD('measure') + '(Get-Help Measure-Folder).Synopsis -match "count"', 'The one-line summary goes under `.SYNOPSIS`, and starts with Counts.'], [PS3_LOAD('measure') + '(Get-Help Measure-Folder -Parameter Unit | Out-String) -match "KB[\\s\\S]*MB[\\s\\S]*GB"', 'Under `.PARAMETER Unit`, say that it can be KB, MB or GB.'], [PS3_LOAD('measure') + '(Get-Help Measure-Folder -Examples | Out-String) -match "EXAMPLE 1 -+\\s+PS C:\\\\>.*Measure-Folder \\S"', 'Add an example: `.EXAMPLE` on one line, and on the next a line to copy, such as `Measure-Folder Downloads -Unit GB`.'], [PS3_LOAD('measure') + 'Measure-Folder Downloads -Unit GB -Verbose', 'The function gives a different answer now. The help goes in a comment, and nothing else needs to change.']],
            nudge: 'The comment starts with `<#` and ends with `#>`. Each name, such as `.SYNOPSIS`, has a line to itself, and what it says goes underneath.',
            hint: '`<#`, `.SYNOPSIS`, your summary, `.PARAMETER Unit`, `KB, MB or GB. It’s MB if you don’t say.`, `.EXAMPLE`, `Measure-Folder Downloads -Unit GB`, `#>`.',
            sol: PS3_M3,
            why: 'Three small changes, and none of them to the sums. It asks for what it needs, refuses what it can’t use, says what it’s doing, and explains itself. That’s most of what makes a cmdlet feel like a cmdlet.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'ps10', title: 'Join the pipeline',
    lessons: [
      {
        id: 'ps10l1', title: 'Take what comes down the pipe', blurb: 'begin, process and end, and why the middle one matters',
        steps: [
          { t: 'learn', h: 'It isn’t listening', oops: true,
            md: 'Cmdlets take what comes down the pipe. Your functions don’t, until you say which setting it should go to.\n\nThe message is long, and means just that: something arrived, and there was nowhere to put it. The function then ran with nothing in `$File`, which is what the odd last line shows.',
            setup: '@files', code: 'function Show-Size {\n  [CmdletBinding()]\n  param($File)\n  "$($File.Name): $($File.Length) bytes"\n}\nGet-Item Documents\\notes.txt | Show-Size' },
          { t: 'learn', h: 'Once for each one',
            md: 'Two changes. `[Parameter(ValueFromPipeline)]` says where each object goes, and `process { }` holds the lines to run for it.\n\nThree files come down the pipe here, so `process` runs three times.',
            setup: '@files', code: 'function Show-Size {\n  param(\n    [Parameter(ValueFromPipeline)]$File\n  )\n  process {\n    "$($File.Name): $($File.Length) bytes"\n  }\n}\nGet-ChildItem Documents -File | Show-Size' },
          { t: 'learn', h: 'Leave process out, and lose most of it',
            md: 'This is the slip that everybody makes. Without `process`, the lines run once, at the very end, when `$File` holds the last thing that came.\n\nThere’s no error. You get one answer where there should be three.',
            setup: '@files', code: 'function Show-Size {\n  param(\n    [Parameter(ValueFromPipeline)]$File\n  )\n  "$($File.Name): $($File.Length) bytes"\n}\nGet-ChildItem Documents -File | Show-Size' },
          { t: 'fix', q: 'This should say hello to all three people. It only greets one. Mend it.', show: true, say: true,
            starter: 'function Get-Hello {\n  param(\n    [Parameter(ValueFromPipeline)]$Name\n  )\n  "Hello, $Name"\n}\n"Jo", "Sam", "Alex" | Get-Hello',
            must: [[/valuefrompipeline/i, 'Keep `[Parameter(ValueFromPipeline)]`, and send the names down the pipe.'], [/\|\s*get-hello/i, 'Keep the last line as it is. It’s the function that needs mending.']],
            hint: 'Put the line that says hello inside `process { }`.',
            sol: 'function Get-Hello {\n  param(\n    [Parameter(ValueFromPipeline)]$Name\n  )\n  process {\n    "Hello, $Name"\n  }\n}\n"Jo", "Sam", "Alex" | Get-Hello' },
          { t: 'learn', h: 'Before the first, and after the last', fig: 'ps-blocks',
            md: '`begin` runs once, before anything arrives. `end` runs once, when there’s no more to come. Between them, they’re how a function adds up: start at nothing, add each one, then say the total.\n\nOnce you use one of the three blocks, everything has to be inside one of them.',
            setup: '@files', code: 'function Get-TotalSize {\n  param(\n    [Parameter(ValueFromPipeline)]$File\n  )\n  begin { $total = 0 }\n  process { $total += $File.Length }\n  end { "$([math]::Round($total / 1MB)) MB" }\n}\nGet-ChildItem Downloads -File | Get-TotalSize' },
          { t: 'choice', q: 'Five files are sent to a function that has all three blocks. How often does each one run?',
            opts: ['`begin` once, `process` five times, and `end` once', '`begin` five times, `process` five times, `end` five times', '`begin` once, `process` once, and `end` five times', '`begin` five times, `process` once, and `end` once'], a: 0,
            why: '`process` is the only one that runs for each object. The other two are for getting ready, and for finishing off.' },
          { t: 'order', q: 'Put these in order, to count what comes down the pipe',
            lines: ['function Get-Count {', '  param([Parameter(ValueFromPipeline)]$Item)', '  begin { $n = 0 }', '  process { $n++ }', '  end { "$n in all" }', '}'],
            why: 'The blocks go in the order they run, which is also the order people read them in.' },
          { t: 'learn', h: 'Or take one fact from each',
            md: 'Sometimes you only want a path. `ValueFromPipelineByPropertyName` fills the setting from a property with the same name, and `[Alias( )]` gives it a second name to look for.\n\nEvery file has a `FullName`. So this works on files from the pipe, and on a path that you type.',
            setup: '@files', code: 'function Get-FirstLine {\n  param(\n  [Parameter(ValueFromPipelineByPropertyName)]\n  [Alias("FullName")]$Path)\n  process { Get-Content $Path -First 1 }\n}\nGet-ChildItem Documents\\*.txt | Get-FirstLine\nGet-FirstLine Downloads\\team-list.csv' },
          { t: 'code', asScript: true, setup: '@files\n@script size.ps1', show: true, say: true, q: 'Write `Format-Size`, which turns numbers of bytes into something people can read.',
            md: '- It takes numbers down the pipe, in `$Bytes`. A number typed after its name works too.\n- For 1MB or more, it says something like: 5.2 MB\n- For less, it says something like: 23.9 KB\n- Both are rounded to one decimal place.\n\nThe last line sends it the sizes of the files in Documents.', starter: '# size.ps1\nfunction Format-Size {\n\n}\nGet-ChildItem Documents -File |\n  ForEach-Object { $_.Length } |\n  Format-Size',
            must: [[/valuefrompipeline/i, 'Say where each number goes, with `[Parameter(ValueFromPipeline)]` in front of `$Bytes`.'], [/process\s*\{/i, 'Put the work inside `process { }`, or only the last number is done.']],
            also: [[PS3_LOAD('size') + '5452595, 94, 1048576 | Format-Size', 'It’s right for small files. For 5452595 it should say 5.2 MB, for 94 it should say 0.1 KB, and for 1048576 it should say 1 MB.'], [PS3_LOAD('size') + 'Format-Size 2048', '`Format-Size 2048`, with no pipe, should say 2 KB.']],
            nudge: 'Inside `process`, use `if ($Bytes -ge 1MB)`, and an `else` for the rest.',
            hint: '`param([Parameter(ValueFromPipeline)]$Bytes)`, then `process {`, `if ($Bytes -ge 1MB) {`, `"$([math]::Round($Bytes / 1MB, 1)) MB"`, `} else {`, the same with KB, `}`, `}`.',
            sol: '# size.ps1\nfunction Format-Size {\n  param(\n    [Parameter(ValueFromPipeline)]$Bytes\n  )\n  process {\n    if ($Bytes -ge 1MB) {\n      "$([math]::Round($Bytes / 1MB, 1)) MB"\n    } else {\n      "$([math]::Round($Bytes / 1KB, 1)) KB"\n    }\n  }\n}\nGet-ChildItem Documents -File |\n  ForEach-Object { $_.Length } |\n  Format-Size' }
        ]
      },
      {
        id: 'ps10l2', title: 'Rehearse, and ask', blurb: '-WhatIf and -Confirm, on a command of your own',
        steps: [
          { t: 'learn', h: 'No rehearsal yet', oops: true,
            md: 'You know to try `-WhatIf` before anything that deletes. This function deletes, and doesn’t have it. At least it refuses, rather than going ahead.',
            setup: '@files', code: 'function Clear-Photo {\n  [CmdletBinding()]\n  param($Folder)\n  Remove-Item $Folder\\*.jpg\n}\nClear-Photo Downloads -WhatIf' },
          { t: 'learn', h: 'One word gives it both',
            md: 'Put `SupportsShouldProcess` in the brackets, and the function has `-WhatIf` and `-Confirm`. The cmdlets inside it rehearse as well, with nothing more for you to write.',
            setup: '@files', code: 'function Clear-Photo {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($Folder)\n  Remove-Item $Folder\\*.jpg\n}\nClear-Photo Downloads -WhatIf\nGet-ChildItem Downloads\\*.jpg -Name' },
          { t: 'learn', h: 'Ask before you act',
            md: 'Your own lines don’t know about `-WhatIf`, so ask. `$PSCmdlet.ShouldProcess( )` is given what will be changed, and what will be done to it.\n\nIn a rehearsal, it shows that as a sentence and answers False, so what’s inside the `if` is skipped. Otherwise it answers True.',
            setup: '@files', code: 'function Clear-Photo {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($Path)\n  if ($PSCmdlet.ShouldProcess($Path, "Delete")) {\n    Remove-Item $Path\n    "Deleted $Path"\n  }\n}\nClear-Photo Downloads\\beach-01.jpg -WhatIf\nClear-Photo Downloads\\beach-01.jpg' },
          { t: 'blank', q: 'Ask first, saying which file and what will be done', code: 'if ($PSCmdlet.___($f.Name, "___")) {\n  Move-Item $f.FullName Archive\n}', gaps: ['ShouldProcess', 'Archive'],
            opts: ['ShouldProcess', 'Archive', 'WhatIf', '$f.FullName', 'Confirm'],
            why: 'The rehearsal then says: What if: Performing the operation "Archive" on target "report.docx".' },
          { t: 'choice', q: 'In a rehearsal, this shows “Deleted beach-01.jpg”, though the file’s still there. Why?\n\n`Remove-Item $f.FullName`\n`"Deleted $($f.Name)"`',
            opts: ['The message isn’t inside an `if` that asks `ShouldProcess`', '`-WhatIf` always shows what the script would have shown', '`Remove-Item` deletes the file, and then puts it back again', 'The message is in double quotes, so it’s run on its own'], a: 0,
            why: '`Remove-Item` rehearsed, and the next line knew nothing about it. Everything that’s only true after the change belongs inside the `if`.' },
          { t: 'fix', q: 'In a rehearsal this should count 0 deleted, and it says 3. Mend it.', show: true, say: true, setup: '@files',
            starter: 'function Clear-Photo {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($Folder)\n  $n = 0\n  foreach ($f in Get-ChildItem $Folder\\*.jpg) {\n    if ($PSCmdlet.ShouldProcess($f.Name, "Delete")) {\n      Remove-Item $f.FullName\n    }\n    $n++\n  }\n  "$n deleted"\n}\nClear-Photo Downloads -WhatIf',
            must: [[/shouldprocess\s*\(/i, 'Keep the `if` that asks `ShouldProcess`.'], [/\$n\s*(\+\+|\+=)/, 'It still has to count: keep `$n++`, somewhere else.'], [/clear-photo\s+downloads\s+-whatif/i, 'Keep `-WhatIf` on the last line. The photos should all still be there.']],
            hint: 'Move `$n++` up a line, so that it’s inside the `if`, after `Remove-Item`.',
            sol: 'function Clear-Photo {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($Folder)\n  $n = 0\n  foreach ($f in Get-ChildItem $Folder\\*.jpg) {\n    if ($PSCmdlet.ShouldProcess($f.Name, "Delete")) {\n      Remove-Item $f.FullName\n      $n++\n    }\n  }\n  "$n deleted"\n}\nClear-Photo Downloads -WhatIf' },
          { t: 'learn', h: 'Make it ask every time',
            md: 'With `-Confirm`, it asks about each one. For something that can’t be undone, have it ask without being told: `ConfirmImpact = "High"`.\n\nThe letters you see after each question were typed. A script that nobody’s watching can say `-Confirm:$false`.',
            setup: '@files', code: 'function Clear-Photo {\n  [CmdletBinding(SupportsShouldProcess,\n    ConfirmImpact = "High")]\n  param($Path)\n  foreach ($f in Get-ChildItem $Path\\*.jpg) {\n    if ($PSCmdlet.ShouldProcess($f.Name, "Delete")) {\n      Remove-Item $f.FullName\n    }\n  }\n}\nClear-Photo Downloads\ny\nl' },
          { t: 'choice', q: 'At the question, what’s the difference between `N` and `L`?',
            opts: ['`N` skips this one and asks about the next. `L` skips all the rest', '`N` stops the function at once. `L` finishes this one, then stops', '`N` answers no for today. `L` answers no whenever it’s run again', '`N` leaves this file as it is. `L` puts back the ones already gone'], a: 0,
            why: 'They stand for No, and No to All. `A` is the other one to be careful with: Yes to All. The question lists them each time.' },
          { t: 'code', asScript: true, setup: '@files\n@script installers.ps1', show: true, only: true, say: true, q: 'Write `Clear-Installer`, which deletes the .exe files in a folder, and can rehearse.',
            md: '- It’s given `$Folder`.\n- For each file that ends in .exe, it asks `ShouldProcess` with the file’s name, and `"Delete installer"`.\n- After it deletes one, it shows something like: Deleted old-setup.exe\n\nFinish with a rehearsal on Downloads.', starter: '# installers.ps1\n',
            must: [[/supportsshouldprocess/i, 'Put `SupportsShouldProcess` inside `[CmdletBinding( )]`.'], [/shouldprocess\s*\(/i, 'Ask with `$PSCmdlet.ShouldProcess( )` before deleting each file.']],
            also: [[PS3_LOAD('installers') + 'Clear-Installer Pictures -WhatIf', 'In a folder with no installers, it should have nothing to say.'], [PS3_LOAD('installers') + 'Clear-Installer Downloads', 'The rehearsal’s right. Without `-WhatIf`, it should delete the file, and show: Deleted old-setup.exe'], ['Get-ChildItem Downloads -Name', 'Without `-WhatIf`, it should delete old-setup.exe and nothing else.']],
            nudge: 'It has the same shape as `Clear-Photo`, two cards back: a loop, an `if` that asks, and two lines inside it.',
            hint: '`[CmdletBinding(SupportsShouldProcess)]`, `param($Folder)`, `foreach ($f in Get-ChildItem $Folder\\*.exe) {`, `if ($PSCmdlet.ShouldProcess($f.Name, "Delete installer")) {`, `Remove-Item $f.FullName`, `"Deleted $($f.Name)"`, `}`, `}`. Then `Clear-Installer Downloads -WhatIf`.',
            showMsg: 'It ran, but the rehearsal isn’t quite right. It should say: What if: Performing the operation "Delete installer" on target "old-setup.exe".',
            sol: '# installers.ps1\nfunction Clear-Installer {\n  [CmdletBinding(SupportsShouldProcess)]\n  param($Folder)\n  foreach ($f in Get-ChildItem $Folder\\*.exe) {\n    if ($PSCmdlet.ShouldProcess($f.Name,\n        "Delete installer")) {\n      Remove-Item $f.FullName\n      "Deleted $($f.Name)"\n    }\n  }\n}\nClear-Installer Downloads -WhatIf' }
        ]
      },
      {
        id: 'ps10l3', title: 'Build: a careful archive', blurb: 'Send files down the pipe, and it puts them away', build: true,
        steps: [
          { t: 'learn', h: 'One job, and any files you like',
            md: 'You’ll write `Move-ToArchive`, which moves whatever files it’s sent into a folder called Archive.\n\nIt won’t have settings for which files. `Get-ChildItem` and `Where-Object` are good at choosing, so let them. Your function only has to be good at putting away.',
            setup: '@files', code: 'Get-ChildItem Downloads\\*.pdf |\n  Select-Object Name, Length' },
          { t: 'code', asScript: true, setup: '@files\n@script archive.ps1', show: true, say: true, q: 'Stage 1. Move each file that comes down the pipe.',
            md: '- Each file arrives in `$File`. The folder is `$To`, which is Archive if nobody says.\n- Make the folder first, once, if it isn’t there.\n- Move each one, and show something like: Moved invoice-1043.pdf\n\nSend it the .pdf files in Downloads.', starter: PS3_A0,
            must: [[/valuefrompipeline/i, 'Say where each file goes, with `[Parameter(ValueFromPipeline)]` in front of `$File`.'], [/process\s*\{/i, 'Move each file inside `process { }`. Without it, only the last one is moved.'], [/\|\s*move-toarchive/i, 'On the last line, send the files down the pipe to `Move-ToArchive`.']],
            also: [[PS3_LOAD('archive') + 'Get-ChildItem Downloads\\*.jpg | Move-ToArchive -To Photos; Get-ChildItem Photos -Name', 'With `-To Photos`, the files should go in Photos. Use `$To` in the function, not the name Archive.']],
            nudge: 'Making the folder is a job for `begin`, and moving is a job for `process`. `$File.FullName` is where the file is now.',
            hint: '`begin {`, `if (-not (Test-Path $To)) {`, `New-Item -ItemType Directory $To | Out-Null`, `}`, `}`. Then `process {`, `Move-Item $File.FullName $To`, `"Moved $($File.Name)"`, `}`.',
            showMsg: 'It ran, but the messages aren’t quite right. There should be one line for each file, such as: Moved invoice-1043.pdf',
            sol: PS3_A1 },
          { t: 'code', asScript: true, carry: true, setup: '@files\n@script archive.ps1', show: true, say: true, q: 'Stage 2. Give it a rehearsal.',
            md: '- Give it `-WhatIf` and `-Confirm`.\n- Ask about each file before it’s moved, with the file’s name and `"Archive"`.\n- In a rehearsal, it mustn’t say that anything was moved.\n\nPut `-WhatIf` on the last line. You’ll see a line about the folder first, as `New-Item` rehearses too.', starter: PS3_A1,
            must: [[/supportsshouldprocess/i, 'Put `[CmdletBinding(SupportsShouldProcess)]` above `param`.'], [/shouldprocess\s*\(/i, 'Ask with `$PSCmdlet.ShouldProcess( )`, inside `process`.'], [/move-toarchive[^\n]*-whatif/i, 'Put `-WhatIf` at the end of the last line.']],
            also: [[PS3_LOAD('archive') + 'Get-ChildItem Downloads\\*.jpg | Move-ToArchive', 'The rehearsal’s right. Without `-WhatIf`, it should still move the files, and say so.'], ['Get-ChildItem Archive -Name', 'Without `-WhatIf`, the files should end up in Archive.']],
            nudge: 'The `if` goes round both lines in `process`: the one that moves, and the one that says so.',
            hint: '`if ($PSCmdlet.ShouldProcess($File.Name, "Archive")) {`, then the two lines, then `}`.',
            showMsg: 'It ran, but the rehearsal isn’t quite right. For each file it should say something like: What if: Performing the operation "Archive" on target "invoice-1043.pdf".',
            sol: PS3_A2 },
          { t: 'code', asScript: true, carry: true, setup: '@files\n@script archive.ps1', show: true, say: true, q: 'Stage 3. Finish with a count, and make it an honest one.',
            md: '- Count each file as it’s moved.\n- At the very end, show something like: 3 moved to Archive\n\nKeep the rehearsal on the last line. This time it should finish with: 0 moved to Archive', starter: PS3_A2,
            must: [[/begin\s*\{[\s\S]*\$\w+\s*=\s*0/i, 'Start the count at 0, in `begin`.'], [/end\s*\{/i, 'Show the count in `end { }`, which runs once, after the last file.']],
            also: [[PS3_LOAD('archive') + 'Get-ChildItem Downloads\\*.pdf | Move-ToArchive', 'The rehearsal’s right. Without `-WhatIf`, it should move three files, and finish with: 3 moved to Archive'], [PS3_LOAD('archive') + 'Get-ChildItem Downloads\\*.jpg | Move-ToArchive -To Photos', 'With `-To Photos`, it should finish with: 3 moved to Photos']],
            nudge: 'The line that adds 1 goes inside the `if`, so that a rehearsal counts nothing.',
            hint: '`$count = 0` in `begin`, `$count++` after `"Moved $($File.Name)"`, and `end { "$count moved to $To" }` after `process`.',
            showMsg: 'It ran, but the last line isn’t quite right. In a rehearsal it should be: 0 moved to Archive',
            sol: PS3_A3,
            why: 'Now try to think of something it can’t archive. Files older than a year, the biggest ten, everything with a word in its name: if you can choose them, you can pipe them here, and rehearse it first.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'ps11', title: 'Jobs that run themselves',
    lessons: [
      {
        id: 'ps11l1', title: 'Work with dates', blurb: 'Last week, thirty days from now, and how old is that file?',
        steps: [
          { t: 'learn', h: 'Forwards and back',
            md: 'A date is an object, and it can do sums. `AddDays` gives you another date, that many days later. Give it a number below zero, and it goes back.\n\nIt knows how long each month is, and about leap years.',
            code: '$today = Get-Date\n$today.AddDays(30)\n$today.AddDays(-7)\n$today.AddDays(-7).DayOfWeek' },
          { t: 'learn', h: 'A date of your own',
            md: '`[datetime]` turns text into a date. Write the year first, then the month and the day, and there’s only one way to read it.\n\nDon’t write 03/12/2026. `[datetime]` reads that the American way, as 12 March, whatever country your PC is set to.',
            code: '[datetime]"2026-12-25"\n[datetime]"03/12/2026"' },
          { t: 'learn', h: 'How long between them?',
            md: 'Take one date from another, and you get a length of time, with properties of its own. `Days` is the whole days. `TotalDays` has the part of a day as well.',
            code: '$xmas = [datetime]"2026-12-25"\n$wait = $xmas - (Get-Date)\n$wait.Days\n$wait.TotalDays\n$wait.Hours' },
          { t: 'choice', q: 'It’s 9 in the morning on 9 December. `$gap` is the time from now until midnight at the start of 11 December. What’s in `$gap.Days`?',
            opts: ['1, as only one whole day fits in that time', '2, as the 11th is two days after the 9th', '1.6, as it’s a day and a bit more than half', '39, as it counts the hours until then'], a: 0,
            why: 'It’s a day and 15 hours. `Days` keeps the whole days, `TotalDays` is 1.6 or so, and `TotalHours` is about 39.' },
          { t: 'code', show: true, say: true, q: 'Sam’s passport runs out on 3 March 2027. Show how many whole days that is from today.', starter: ``,
            must: [[/get-date|new-timespan|\[datetime\]::(now|today)/i, 'Start from today, with `Get-Date`, so that it’s right tomorrow as well.']],
            hint: '`([datetime]"2027-03-03" - (Get-Date)).Days`.',
            showMsg: 'It ran, but it didn’t show the right number. Take today from 2027-03-03, then ask for `.Days`.',
            sol: '([datetime]"2027-03-03" - (Get-Date)).Days' },
          { t: 'learn', h: 'Old files',
            md: 'Dates can be compared, and earlier counts as less. So work out a limit, then keep the files that were last changed before it.\n\n`-lt $limit` means longer ago than the limit.',
            setup: '@files', code: '$limit = (Get-Date).AddDays(-60)\nGet-ChildItem Downloads -File |\n  Where-Object LastWriteTime -lt $limit |\n  Select-Object Name, LastWriteTime' },
          { t: 'blank', q: 'Files changed in the last week', code: '$limit = (Get-Date).AddDays(___)\nGet-ChildItem -File |\n  Where-Object LastWriteTime ___ $limit', gaps: ['-7', '-gt'],
            opts: ['-7', '-gt', '7', '-lt', '-eq'],
            why: 'The limit is still a week ago. This time you want what’s later than it, so it’s greater than.' },
          { t: 'learn', h: 'Names that sort themselves',
            md: 'Name a folder with the date, year first, and the names go in order of time, even though they’re only text. `ToString` gives any date that shape.\n\nSo you can compare them as text, which you’ll use at the end of this unit. The last line shows why the year goes first: with the day in front, 2 December comes before 9 November.',
            code: '$week = (Get-Date).AddDays(-7)\n$week.ToString("yyyy-MM-dd")\n"2026-12-02" -lt "2026-12-09"\n"02-12-2026" -lt "09-11-2026"' },
          { t: 'code', setup: '@files', show: true, q: 'Show the `Name` and `LastWriteTime` of the files in Downloads that nobody has changed for more than 90 days, oldest first.', starter: ``,
            must: [[/adddays\s*\(\s*-\s*90\s*\)|new-timespan/i, 'Work out the limit from today, with `(Get-Date).AddDays(-90)`.']],
            hint: '`$limit = (Get-Date).AddDays(-90)`. Then `Get-ChildItem Downloads -File`, `Where-Object LastWriteTime -lt $limit`, `Sort-Object LastWriteTime` and `Select-Object Name, LastWriteTime`, with pipes between.',
            sol: '$limit = (Get-Date).AddDays(-90)\nGet-ChildItem Downloads -File |\n  Where-Object LastWriteTime -lt $limit |\n  Sort-Object LastWriteTime |\n  Select-Object Name, LastWriteTime' }
        ]
      },
      {
        id: 'ps11l2', title: 'Put a script on the schedule', blurb: 'Windows runs it for you, whether you remember or not',
        steps: [
          { t: 'learn', h: 'Settings in a bundle',
            md: 'Some commands need a lot of settings, and the line gets too long to read. Put the settings in a hash table, then hand it over with `@` in front of its name.\n\nEach name in the table is a setting. A switch is given as `$true`. This is called splatting.',
            setup: '@files', code: '$look = @{\n  Path   = "Downloads"\n  Filter = "*.pdf"\n  File   = $true\n}\nGet-ChildItem @look' },
          { t: 'learn', h: 'What, and when', fig: 'ps-task',
            md: 'Windows has a list of jobs to run by itself, in Task Scheduler. A task needs an action, which is what to run, and a trigger, which is when.\n\nMake those two, then register the task under a name.',
            code: '$do = New-ScheduledTaskAction calc.exe\n$at = New-ScheduledTaskTrigger -Daily -At 5pm\n$task = @{\n  TaskName = "Sums at five"\n  Action   = $do\n  Trigger  = $at\n}\nRegister-ScheduledTask @task' },
          { t: 'learn', h: 'Run a script',
            md: 'A .ps1 file isn’t a program, so the task runs PowerShell, and tells it which file. `-NoProfile` leaves out anything you’ve set up for your own windows.\n\nGive the script’s whole path. The task doesn’t know which folder you’re in now.',
            setup: PS3_TEXT('tidy.ps1', '# tidy.ps1\nRemove-Item C:\\Users\\Sam\\Downloads\\*.tmp') + '\n@policy RemoteSigned', code: '$run = @{\n  Execute  = "powershell.exe"\n  Argument = "-NoProfile -File $HOME\\tidy.ps1"\n}\n$do = New-ScheduledTaskAction @run\n$at = New-ScheduledTaskTrigger -Daily -At 6pm\n$task = @{\n  TaskName = "Tidy"\n  Action   = $do\n  Trigger  = $at\n}\nRegister-ScheduledTask @task' },
          { t: 'learn', h: 'Don’t wait for six o’clock',
            md: 'Run it now, and see how it went. `LastTaskResult` is 0 if the script got to its end. Before it has ever run, it’s 267011.\n\n`NextRunTime` shows whether you got the trigger right.',
            setup: PS3_TEXT('tidy.ps1', '# tidy.ps1\nRemove-Item C:\\Users\\Sam\\Downloads\\*.tmp') + '\n@policy RemoteSigned\n' + PS3_TASK('Tidy', 'tidy.ps1'), code: 'Start-ScheduledTask Tidy\nGet-ScheduledTaskInfo Tidy' },
          { t: 'code', setup: PS3_TEXT('photos.ps1', '# photos.ps1\nCopy-Item C:\\Users\\Sam\\Pictures\\*.jpg C:\\Users\\Sam\\Desktop') + '\n@policy RemoteSigned', q: 'photos.ps1 is in `C:\\Users\\Sam`. Have Windows run it every Friday at 16:30, as a task called Photos.', starter: ``,
            must: [[/register-scheduledtask/i, 'Put it on the schedule with `Register-ScheduledTask`.']],
            nudge: 'For one day a week, the trigger is `-Weekly -DaysOfWeek Friday`, and `-At` gives the time.',
            hint: '`$do = New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -File C:\\Users\\Sam\\photos.ps1"`, `$when = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Friday -At 16:30`, then `Register-ScheduledTask Photos -Action $do -Trigger $when`.',
            sol: '$run = @{\n  Execute  = "powershell.exe"\n  Argument = "-NoProfile -File C:\\Users\\Sam\\photos.ps1"\n}\n$when = @{\n  Weekly     = $true\n  DaysOfWeek = "Friday"\n  At         = "16:30"\n}\n$task = @{\n  TaskName = "Photos"\n  Action   = New-ScheduledTaskAction @run\n  Trigger  = New-ScheduledTaskTrigger @when\n}\nRegister-ScheduledTask @task' },
          { t: 'learn', h: 'All is well, and nothing was done',
            md: 'diary.ps1 works when Sam runs it. On the schedule, the result is 0, and there’s no diary.txt.\n\nA task starts in `C:\\Windows\\System32`, not in your folder. The script tried to write its file there, Windows said no, and nobody was watching. Check that the job was done, as well as the number.',
            setup: PS3_TEXT('diary.ps1', PS3_DIARY) + '\n@policy RemoteSigned\n' + PS3_TASK('Diary', 'diary.ps1'), code: 'Get-Content diary.ps1\nStart-ScheduledTask Diary\n(Get-ScheduledTaskInfo Diary).LastTaskResult\nTest-Path diary.txt' },
          { t: 'code', asScript: true, setup: '@script diary.ps1\n@policy RemoteSigned\n' + PS3_TASK('Diary', 'diary.ps1'), q: 'Mend diary.ps1, so that it works from any folder.',
            md: 'Inside a script, `$PSScriptRoot` is the folder that the script is in. Use it to say exactly where diary.txt goes.\n\nLoop runs it for you here, and then as a task.', starter: PS3_DIARY,
            must: [[/\$psscriptroot/i, 'Use `$PSScriptRoot`, so that the script can be moved to another folder and still work.']],
            also: [['Remove-Item diary.txt; Start-ScheduledTask Diary; Get-Content diary.txt', 'It works from here, but not yet as a task. The file’s path should start with `$PSScriptRoot\\`.']],
            hint: 'Change `diary.txt` to `$PSScriptRoot\\diary.txt`.',
            sol: PS3_DIARY.replace('Add-Content diary.txt', 'Add-Content $PSScriptRoot\\diary.txt') },
          { t: 'learn', h: 'If the PC was off',
            md: 'A task that was due while the PC was off is missed, unless its settings say to catch up. On a laptop, it won’t start on battery either, unless you allow it.\n\nTo change your mind, `-Force` replaces a task, and `Unregister-ScheduledTask` removes one. It asks first.',
            setup: PS3_TEXT('tidy.ps1', '# tidy.ps1\nRemove-Item C:\\Users\\Sam\\Downloads\\*.tmp') + '\n@policy RemoteSigned\n' + PS3_TASK('Tidy', 'tidy.ps1'), code: '$how = @{\n  StartWhenAvailable      = $true\n  AllowStartIfOnBatteries = $true\n}\n$set = New-ScheduledTaskSettingsSet @how\nSet-ScheduledTask Tidy -Settings $set\nUnregister-ScheduledTask Tidy\ny' },
          { t: 'choice', q: 'A script that works by hand does nothing when the task runs it. `LastTaskResult` is 0. What would you check first?',
            opts: ['Whether it uses names such as `log.txt`, with no path', 'Whether the task’s name has a space in the middle of it', 'Whether 0 means that Windows never started the script', 'Whether the script is too long to be run on a schedule'], a: 0,
            why: 'It ran, and got to the end. So look at what’s different: the folder it started in. A name with no path means a different file there.' }
        ]
      },
      {
        id: 'ps11l3', title: 'Build: a backup every evening', blurb: 'One script that copies, clears up, and puts itself on the schedule', build: true,
        steps: [
          { t: 'learn', h: 'A backup you don’t have to remember',
            md: 'You’ll write backup.ps1, which copies Documents into a folder with today’s date for a name. Then it’ll clear out the old ones, and at the end it’ll put itself on the schedule.\n\nThe backup goes on the same drive, which is fine for practice. A real one belongs on another drive, or another PC.',
            setup: '@files', code: 'Get-ChildItem Documents -Recurse -Name\nGet-Date -Format "yyyy-MM-dd"' },
          { t: 'code', asScript: true, setup: '@files\n@script backup.ps1', q: 'Stage 1. Copy Documents into a folder named after today.',
            md: 'The first two lines are done. `$from` is the folder to copy, and `$day` is today’s date.\n\n- The copy goes in Backup, in a folder with today’s date as its name.\n- Copy everything in Documents, with the folders inside it.\n- Running it twice in a day shouldn’t cause an error.', starter: PS3_K0,
            must: [[/\$psscriptroot[^\n]*backup/i, 'Start the path of the backup with `$PSScriptRoot` too. A task won’t start in this folder.'], [/-recurse/i, 'Put `-Recurse` on `Copy-Item`, or the folders arrive empty.']],
            also: [['& $HOME\\backup.ps1', 'Run twice in one day, it shows something it shouldn’t. `-Force` on `New-Item`, and on `Copy-Item`, lets it go over what’s there. `Out-Null` hides the new folder.'], ['Set-Location C:\\; & $HOME\\backup.ps1; Get-ChildItem $HOME\\Backup -Recurse -Name', 'It works from here. Run from another folder, it should do just the same.']],
            nudge: 'Make the folder first, with `New-Item -ItemType Directory` and `-Force`. `$from\\*` means everything in the folder.',
            hint: '`$to = "$PSScriptRoot\\Backup\\$day"`, `New-Item -ItemType Directory $to -Force | Out-Null`, `Copy-Item $from\\* $to -Recurse -Force`.',
            sol: PS3_K1 },
          { t: 'code', asScript: true, carry: true, setup: PS3_KSET + '\n@script backup.ps1', q: 'Stage 2. Clear out backups that are more than 14 days old.',
            md: 'There are four older backups now. Two of them should go.\n\n- Work out the date 14 days ago, in the same shape as the folders’ names.\n- Delete the folders in Backup whose name comes before it.\n\nDo it after the new copy is made, so that there’s always at least one.', starter: PS3_K1,
            must: [[/adddays\s*\(\s*-\s*14\s*\)/i, 'Work out the limit from today, with `(Get-Date).AddDays(-14)`.'], [/copy-item[\s\S]*remove-item/i, 'Delete the old ones after the new copy has been made, not before.']],
            nudge: 'The names are text, so make the limit text as well, with `.ToString("yyyy-MM-dd")`. Then keep the folders with `Where-Object Name -lt`.',
            hint: '`$limit = (Get-Date).AddDays(-14)`, `$old = $limit.ToString("yyyy-MM-dd")`, then `Get-ChildItem $PSScriptRoot\\Backup -Directory | Where-Object Name -lt $old | Remove-Item -Recurse`.',
            sol: PS3_K2 },
          { t: 'code', asScript: true, carry: true, setup: PS3_KSET + '\n@script backup.ps1 -Install', q: 'Stage 3. Add `-Install`, which puts the script on the schedule.',
            md: '- At the very top, `param` has one switch, `$Install`.\n- With it, the script registers a task called Evening backup, which runs this script every day at 18:00. Then it stops, without making a backup.\n- Without it, it does what it did before.\n\nInside a script, `$PSCommandPath` is its own whole path. Loop runs it with `-Install` here.', starter: PS3_K2,
            must: [[/param\s*\(\s*\[switch\]\s*\$install/i, 'Start with `param([switch]$Install)`, above everything but comments.'], [/if\s*\(\s*\$install\s*\)/i, 'Put the lines that make the task inside `if ($Install) { }`.'], [/\$pscommandpath|\$psscriptroot\\backup\.ps1/i, 'Use `$PSCommandPath` for the script’s path, so that it’s right wherever the file is kept.']],
            also: [['(Get-ScheduledTask "Evening backup").Actions | Select-Object Execute, Arguments', 'The task should run powershell.exe, with `-NoProfile -File` and then `$PSCommandPath`.'], ['Start-ScheduledTask "Evening backup"; Get-ChildItem Backup -Name', 'The task is there. When it runs, it should make today’s backup, and clear out the two old ones.']],
            nudge: 'After the task is registered, `return` leaves the script. An action and a trigger can each be made inside the hash table.',
            hint: '`$do = New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -File $PSCommandPath"`, `$when = New-ScheduledTaskTrigger -Daily -At 6pm`, `Register-ScheduledTask "Evening backup" -Action $do -Trigger $when`, then `return`.',
            sol: PS3_K3,
            why: 'Copy that one file to any PC where your scripts are allowed to run, run it once with `-Install`, and it’s backed up every evening from then on. The part most people never do is the next one: restore a file from it, before you need to.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'ps12', title: 'Modules',
    lessons: [
      {
        id: 'ps12l1', title: 'From a script to a module', blurb: 'One file of functions, loaded and unloaded as one thing',
        steps: [
          { t: 'learn', h: 'A box with a name on it',
            md: 'Save a file of functions with the ending .psm1, and it’s a module. `Import-Module` loads it, and PowerShell remembers where each function came from.\n\nThat’s better than loading a script with a dot: you can ask what’s in it, and take it out again.',
            setup: PS3_TEXT('SamTools.psm1', PS3_SAM2) + '\n@files\n@policy RemoteSigned', code: 'Import-Module .\\SamTools.psm1\nGet-Command -Module SamTools\nGet-Size Documents\\report.docx\nRemove-Module SamTools' },
          { t: 'learn', h: 'What the world sees',
            md: '`Get-Size` uses a small helper, `Format-Size`. Nobody else needs that one, so it’s kept inside.\n\n`Export-ModuleMember`, at the bottom of the file, lists the functions that others can use. Leave it out, and they can use them all.',
            setup: PS3_TEXT('SamTools.psm1', PS3_SAM2) + '\n@files\n@policy RemoteSigned', oops: true, code: 'Get-Content SamTools.psm1\nImport-Module .\\SamTools.psm1\nFormat-Size 24576' },
          { t: 'choice', q: 'Why keep a helper function private?',
            opts: ['You can change it later, and nobody’s script will break', 'Private functions run faster than the ones you export', 'A module is only allowed to export one function at a time', 'Other people can’t open the file and read how it works'], a: 0,
            why: 'Once people use a function, you have to keep it working the way they expect. What’s private is yours to change. Anyone can still open the file and read it.' },
          { t: 'learn', h: 'You changed it, and nothing happened',
            md: 'PowerShell reads the file once, when it’s imported. Change the file, import it again, and it says to itself: I have that already.\n\n`-Force` makes it read the file again. You’ll type that a lot while you’re writing one.',
            setup: PS3_TEXT('Hello.psm1', 'function Get-Hello { "Hello" }') + '\n@policy RemoteSigned', code: 'Import-Module .\\Hello.psm1\n$new = \'function Get-Hello { "Hi!" }\'\nSet-Content Hello.psm1 $new\nImport-Module .\\Hello.psm1\nGet-Hello\nImport-Module .\\Hello.psm1 -Force\nGet-Hello' },
          { t: 'code', asScript: true, setup: '@files\n@policy RemoteSigned\n@script SamTools.psm1 Get-Command -Module SamTools', show: true, q: 'Turn these two functions into a module that offers only `Get-Size`.',
            md: 'This file is saved as SamTools.psm1. Run imports it, then lists what it offers.', starter: PS3_SAM,
            must: [[/export-modulemember/i, 'Say what others can use, with `Export-ModuleMember` at the bottom.'], [/function\s+format-size/i, 'Keep `Format-Size`. `Get-Size` still needs it.']],
            also: [['Get-Size Downloads\\jingle.mp3', '`Get-Size Downloads\\jingle.mp3` should still say 5.2 MB.']],
            hint: 'At the bottom: `Export-ModuleMember -Function Get-Size`.',
            sol: PS3_SAM2 },
          { t: 'learn', h: 'Verbs that everyone knows',
            md: 'Import a module with a function called `Delete-Photo`, and PowerShell warns you. There’s a list of approved verbs, and Delete isn’t on it: the word is Remove.\n\nWith one verb for each job, people can guess a command’s name. `Get-Verb` shows the list.',
            setup: PS3_TEXT('Photos.psm1', 'function Delete-Photo { "Gone" }') + '\n@policy RemoteSigned', code: 'Import-Module .\\Photos.psm1\nGet-Verb re*' },
          { t: 'choice', q: 'You’re naming a function that makes a new, empty diary. Which name has an approved verb?',
            opts: ['`New-Diary`', '`Create-Diary`', '`Make-Diary`', '`Build-Diary`'], a: 0,
            why: 'It’s New, as in `New-Item`. Create and Make aren’t on the list at all. Build is on it in PowerShell 7, for putting something together from its parts, and not in Windows PowerShell 5.1.' },
          { t: 'spot', q: 'After `Import-Module`, `Get-Age` isn’t found. Which line is wrong?', code: 'function Get-Age {\n  param($Path)\n  (Get-Item $Path).LastWriteTime\n}\nfunction Get-Size {\n  param($Path)\n  (Get-Item $Path).Length\n}\nExport-ModuleMember -Function Get-Size', a: 9,
            why: 'The last line lists what others can use, and `Get-Age` isn’t on it. It should end `-Function Get-Size, Get-Age`. It’s easy to add a function and forget the list.' }
        ]
      },
      {
        id: 'ps12l2', title: 'Where modules live', blurb: 'A folder of its own, a version number, and other people’s modules',
        steps: [
          { t: 'learn', h: 'Where PowerShell looks',
            md: '`$env:PSModulePath` is a list of folders, with semicolons between. A module in one of them can be used from any window, whichever folder you’re in.\n\nThe first is yours, in Documents. The other two are for everyone who uses the PC, and changing those needs an administrator.',
            code: '$env:PSModulePath -split ";"' },
          { t: 'learn', h: 'A folder of the same name', fig: 'ps-module',
            md: 'Inside Modules, each module has a folder, and the file in it has the folder’s name. SamTools.psm1 goes in SamTools.\n\nGet that right, and you never import it again. Use one of its functions, and PowerShell finds the module and loads it.',
            setup: PS3_TEXT('SamTools.psm1', PS3_SAM2) + '\n@files\n@policy RemoteSigned', code: '$mine = "$HOME\\Documents\\WindowsPowerShell"\n$to = "$mine\\Modules\\SamTools"\nNew-Item -ItemType Directory $to | Out-Null\nCopy-Item SamTools.psm1 $to\nGet-Size Documents\\report.docx' },
          { t: 'choice', q: 'Sam puts Photos.psm1 straight into the Modules folder, and none of its functions are found. What’s wrong?',
            opts: ['It has to be in a folder called Photos, inside Modules', 'It has to be imported once first, by an administrator', 'It has to be renamed to Modules.psm1, like the folder', 'It has to be a .ps1 file, as .psm1 files aren’t loaded'], a: 0,
            why: 'PowerShell looks for `Modules\\Photos\\Photos.psm1`. The folder gives a module room for other files, such as the next one you’ll meet.' },
          { t: 'code', setup: PS3_TEXT('SamTools.psm1', PS3_SAM2) + '\n@files\n@policy RemoteSigned', show: true, say: true, q: 'SamTools.psm1 is here in your folder. Copy it to where PowerShell will find it by itself, then use `Get-Size` on Documents\\budget.xlsx.',
            md: 'Your Modules folder is Documents\\WindowsPowerShell\\Modules. It isn’t there yet, and `New-Item` makes any folders that are missing on the way.', starter: ``,
            mustNot: [[/import-module|\bipmo\b/i, 'Leave out `Import-Module`. If the file’s in the right place, PowerShell loads it by itself.']],
            nudge: 'It needs a folder of its own inside Modules, called SamTools.',
            hint: '`$to = "$HOME\\Documents\\WindowsPowerShell\\Modules\\SamTools"`, `New-Item -ItemType Directory $to`, `Copy-Item SamTools.psm1 $to`, `Get-Size Documents\\budget.xlsx`.',
            sol: '$to = "$HOME\\Documents\\WindowsPowerShell\\Modules\\SamTools"\nNew-Item -ItemType Directory $to | Out-Null\nCopy-Item SamTools.psm1 $to\nGet-Size Documents\\budget.xlsx' },
          { t: 'learn', h: 'Its facts, in a file of their own',
            md: 'A manifest is a .psd1 file beside the .psm1. It holds the module’s version, who wrote it, what it’s for, and which functions it offers.\n\n`RootModule` names the .psm1 file. Leave that out, and the module loads with nothing in it.',
            setup: PS3_TEXT('SamTools.psm1', PS3_SAM2) + '\n@files\n@policy RemoteSigned\n' + PS3_HOME + '\nCopy-Item SamTools.psm1 Documents\\WindowsPowerShell\\Modules\\SamTools\n@cd C:\\Users\\Sam\\Documents\\WindowsPowerShell\\Modules\\SamTools', code: '$facts = @{\n  Path              = "SamTools.psd1"\n  RootModule        = "SamTools.psm1"\n  ModuleVersion     = "1.0.0"\n  Description       = "Small jobs with files"\n  FunctionsToExport = "Get-Size"\n}\nNew-ModuleManifest @facts\nGet-Module SamTools -ListAvailable' },
          { t: 'choice', q: 'A year from now, Jo says that `Get-Size` gives a strange answer. How does a version number help?',
            opts: ['You can tell whether Jo has the copy that you’ve since put right', 'PowerShell uses it to download your newest copy to Jo’s PC', 'It tells PowerShell which of the functions have a fault in them', 'Jo can change the number, to go back to how it used to work'], a: 0,
            why: '`Get-Module SamTools -ListAvailable` on Jo’s PC shows it. Without a manifest the version is 0.0, on every copy you ever gave out.' },
          { t: 'learn', h: 'Other people’s modules',
            md: 'The PowerShell Gallery is a website of modules that anybody can add to. `ImportExcel` is a well-known one, which reads and writes spreadsheets without Excel.\n\n`-Scope CurrentUser` installs it for you alone, with no administrator needed. The question is a fair one: that’s somebody else’s code, about to run as you.',
            code: 'Find-Module ImportExcel\nInstall-Module ImportExcel -Scope CurrentUser\ny\nGet-Module ImportExcel -ListAvailable' },
          { t: 'choice', q: 'You find a module in the Gallery that does just what you need. What’s sensible before you install it?',
            opts: ['See who made it, how many people use it, and where its code is', 'Nothing more, as everything in the Gallery is written by Microsoft', 'Turn the execution policy off, so that it can’t do any harm', 'Install it as an administrator, so that Windows can check it over'], a: 0,
            why: 'The Gallery’s page for each module shows its author, its downloads and usually a link to its code. Watch for names that are nearly the same as a famous one.' },
          { t: 'code', setup: PS3_TEXT('SamTools.psm1', PS3_SAM2) + '\n@files\n@policy RemoteSigned\n' + PS3_HOME + '\nCopy-Item SamTools.psm1 Documents\\WindowsPowerShell\\Modules\\SamTools\n@cd C:\\Users\\Sam\\Documents\\WindowsPowerShell\\Modules\\SamTools', show: true, q: 'You’re in the SamTools folder. Give the module a manifest, SamTools.psd1, as version 1.2.0. Then list the module, to see that PowerShell has noticed.',
            md: 'It should offer `Get-Size`, and nothing else. Add a description as well, if you like.', starter: ``,
            must: [[/new-modulemanifest/i, 'Make the file with `New-ModuleManifest`.'], [/rootmodule/i, 'Say which file has the functions, with `RootModule`.']],
            nudge: 'Four settings are needed: the path of the new file, the root module, the version, and the functions to export.',
            hint: 'A hash table with `Path`, `RootModule`, `ModuleVersion` and `FunctionsToExport`, then `New-ModuleManifest @facts`, then `Get-Module SamTools -ListAvailable`.',
            sol: '$facts = @{\n  Path              = "SamTools.psd1"\n  RootModule        = "SamTools.psm1"\n  ModuleVersion     = "1.2.0"\n  FunctionsToExport = "Get-Size"\n}\nNew-ModuleManifest @facts\nGet-Module SamTools -ListAvailable' }
        ]
      },
      {
        id: 'ps12l3', title: 'Build: your own toolbox', blurb: 'Three tools and a private helper, there in every window', build: true,
        steps: [
          { t: 'learn', h: 'Everything from Level 3, in one file',
            md: 'You’ll build SamTools, a module for keeping folders under control: how full is it, what’s old, and clear that out.\n\nThe file’s already in the right place, in your Modules folder. Each time you press Run, Loop saves it, imports it, and tries it.',
            setup: '@files\n@policy RemoteSigned\n' + PS3_HOME + '\n@cd C:\\Users\\Sam\\Documents\\WindowsPowerShell\\Modules\\SamTools', code: 'Get-Location\nGet-ChildItem $HOME\\Downloads -File |\n  Sort-Object LastWriteTime |\n  Select-Object Name, LastWriteTime -First 4' },
          { t: 'code', asScript: true, setup: PS3_TSET('Measure-Folder $HOME\\Downloads'), show: true, q: 'Stage 1. Add `Measure-Folder`, and keep the helper to yourself.',
            md: '`Format-Size` is done: it turns bytes into text, such as 7.3 GB.\n\n- `$Path` has to be given.\n- Hand back one object, with `Files`, the number of files, and `Size`, from `Format-Size`.\n- Others can use `Measure-Folder`, and not `Format-Size`.', starter: PS3_T_SIZE,
            must: [[/function\s+measure-folder/i, 'Call the function `Measure-Folder`.'], [/mandatory/i, 'Put `[Parameter(Mandatory)]` in front of `$Path`.'], [/export-modulemember/i, 'At the bottom, list what others can use, with `Export-ModuleMember`.']],
            also: [['Get-Command -Module SamTools', 'The module should offer `Measure-Folder`, and nothing else.'], ['Measure-Folder $HOME\\Pictures', 'It works for Downloads. For another folder it gives the wrong answer, so check that you’ve used `$Path`.']],
            nudge: '`Measure-Object Length -Sum` has both numbers you need: `Count` and `Sum`. `[PSCustomObject]@{ }` makes the object.',
            hint: '`$m = Get-ChildItem $Path -File | Measure-Object Length -Sum`, then `[PSCustomObject]@{`, `Files = $m.Count`, `Size = Format-Size $m.Sum`, `}`. At the bottom, `Export-ModuleMember -Function Measure-Folder`.',
            sol: PS3_T1 },
          { t: 'code', asScript: true, carry: true, setup: PS3_TSET('Get-OldFile $HOME\\Downloads 200 | Select-Object Name, Length'), show: true, q: 'Stage 2. Add `Get-OldFile`, which finds what nobody has touched.',
            md: '- `$Path` has to be given.\n- `$Days` is a number from 1 to 3650, and it’s 90 if nobody says.\n- Hand back the files, not text, that were last changed longer ago than that.\n- Others can use this one too.', starter: PS3_T1,
            must: [[/function\s+get-oldfile/i, 'Call the function `Get-OldFile`.'], [/validaterange/i, 'Put `[ValidateRange(1, 3650)]` in front of `$Days`.'], [/\$days\s*=\s*90\b/i, '`$Days` should be 90 if nobody says: `$Days = 90`.'], [/adddays/i, 'Work out the limit from today, with `AddDays`.']],
            also: [['(Get-OldFile $HOME\\Downloads).Count', '`Get-OldFile` with no number should use 90 days. In Downloads, that’s six files.'], ['Get-Command -Module SamTools', 'The module should offer `Measure-Folder` and `Get-OldFile`, and nothing else. Check the last line.'], ['Measure-Folder $HOME\\Pictures', '`Measure-Folder` gives a different answer now. Put it back as it was.']],
            nudge: 'For 90 days ago, the number has to be below zero: `AddDays(-$Days)`.',
            hint: '`$limit = (Get-Date).AddDays(-$Days)`, then `Get-ChildItem $Path -File | Where-Object LastWriteTime -lt $limit`. Add `Get-OldFile` to the list on the last line, after a comma.',
            sol: PS3_T2 },
          { t: 'code', asScript: true, carry: true, setup: PS3_TSET('Get-OldFile $HOME\\Downloads 200 | Clear-OldFile -WhatIf'), show: true, say: true, q: 'Stage 3. Add `Clear-OldFile`, which deletes what it’s sent, and can rehearse.',
            md: '- It takes files down the pipe.\n- Ask `ShouldProcess` about each, with the file’s name and `"Delete"`.\n- Add up the size of what’s deleted, and finish with something like: Freed 5.9 GB\n\nIn a rehearsal, that’s: Freed 0 MB', starter: PS3_T2,
            must: [[/function\s+clear-oldfile/i, 'Call the function `Clear-OldFile`.'], [/supportsshouldprocess/i, 'Give it `-WhatIf`, with `[CmdletBinding(SupportsShouldProcess)]`.'], [/shouldprocess\s*\(/i, 'Ask with `$PSCmdlet.ShouldProcess( )` before each file is deleted.'], [/valuefrompipeline/i, 'Say where each file goes, with `[Parameter(ValueFromPipeline)]`.']],
            also: [['Get-OldFile $HOME\\Downloads 200 | Clear-OldFile', 'The rehearsal’s right. Without `-WhatIf`, it should delete the two files, and say: Freed 5.9 GB'], ['Get-ChildItem $HOME\\Downloads -Name', 'Without `-WhatIf`, it should delete just the files it was sent.'], ['Get-Command -Module SamTools', 'The module should offer all three tools, and not `Format-Size`. Check the last line.']],
            nudge: 'It has three blocks: start at 0, delete and add, then say the total with `Format-Size`.',
            hint: '`begin { $freed = 0 }`. In `process`: `if ($PSCmdlet.ShouldProcess($File.Name, "Delete")) {`, `Remove-Item $File.FullName`, `$freed += $File.Length`, `}`. Then `end { "Freed $(Format-Size $freed)" }`. Add it to the last line.',
            showMsg: 'It ran, but the rehearsal isn’t quite right. There should be a line for each of the two files, and then: Freed 0 MB',
            sol: PS3_T3,
            why: 'That completes Level 3. Open any new window, type `Get-OldFile`, and it’s there, as if it came with Windows. Your tools refuse what they can’t use, explain themselves, rehearse, and work together down a pipe. That’s how the people who write cmdlets write them.' }
        ]
      }
    ]
  }
);
