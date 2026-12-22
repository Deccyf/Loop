/* PowerShell, Level 4 (units ps13 to ps16): beyond this PC. Asking websites for data and sending it; what Windows knows about itself, and
   the registry; commands on many PCs, and slow ones side by side; keys that stay out of scripts, and scripts that nobody's watching.
   On the same practice PC (language `ps`, sim-win.js). The town's site, api.town.example, and the team's board, board.example, are made up.
   Nothing here really waits: a slow site or Start-Sleep moves the practice PC's own clock on, and the lessons say so.
   A hidden check that starts with '@web down' (or busy, or slow) and a new line changes the conditions before its command.
   PS4_TEXT makes a file for a set-up. PS4_API, PS4_KEYS and PS4_KEY are variables or files that a step says are ready. */
var PS4_TEXT = function (name, code) { return '@text ' + name + ' | ' + code.replace(/\n/g, '\\n'); };
var PS4_API = '@var $api = "https://api.town.example"';
var PS4_KEYS = '@var $cv = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion"\n@var $look = "$cv\\Themes\\Personalize"';
var PS4_KEY = '@cred C:\\Users\\Sam\\board.xml | board | harbour-7431';
/* the builds, a stage at a time */
var PS4_N0 = '# note.ps1\n$api = "https://api.town.example"\n$w = Invoke-RestMethod "$api/weather"\n';
var PS4_N1 = PS4_N0 + '$street = @{ street = "Mill Lane" }\n$bin = Invoke-RestMethod "$api/bins" -Body $street\n$day = ([datetime]$bin.next).DayOfWeek\n"Now $($w.now) degrees, and $($w.high) later"\n"Bins: $($bin.colour), on $day"';
var PS4_N2 = PS4_N1 + '\nif ($w.rain -ge 50) {\n  "Take an umbrella"\n}\n$stop = @{ stop = "Mill Lane" }\n$buses = Invoke-RestMethod "$api/buses" -Body $stop\nforeach ($b in $buses | Select-Object -First 2) {\n  "Bus $($b.route) to $($b.to): $($b.minutes) min"\n}';
var PS4_N3 = '# note.ps1\n$api = "https://api.town.example"\nfunction Get-Note {\n' + PS4_N2.replace(/^# note.ps1\n.*\n/, '').replace(/^/gm, '  ') + '\n}\ntry {\n  $note = Get-Note\n} catch {\n  $note = "The town\'s site isn\'t answering"\n}\nSet-Content $HOME\\Desktop\\today.txt $note';
var PS4_R0 = '# report.ps1\n$os = Get-CimInstance Win32_OperatingSystem\n$c = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'"\n';
var PS4_R1 = PS4_R0 + '$facts = [PSCustomObject]@{\n  Name   = $env:COMPUTERNAME\n  System = $os.Caption\n  DaysOn = ((Get-Date) - $os.LastBootUpTime).Days\n  FreeGB = [math]::Round($c.FreeSpace / 1GB)\n}\n$facts';
var PS4_R2 = PS4_R1.replace(/\n\$facts$/, '') + '\n$run = "\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"\n$starts = foreach ($hive in "HKCU:", "HKLM:") {\n  $key = Get-Item "$hive$run"\n  foreach ($name in $key.Property) {\n    [PSCustomObject]@{ Starts = $name; From = $hive }\n  }\n}\n$starts';
var PS4_R3 = PS4_R2.replace(/\n\$starts$/, '') + '\n$top = $facts | ConvertTo-Html -As List -Fragment\n$starts |\n  ConvertTo-Html -Title "PC report" -PreContent $top |\n  Set-Content $HOME\\report.html';
var PS4_IT = '@admin\n@fleet\n@cd C:\\Users\\ITAdmin\n';
var PS4_H_LOOK = '$look = {\n  $os = Get-CimInstance Win32_OperatingSystem\n  $c = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'"\n  [PSCustomObject]@{\n    PC     = $env:COMPUTERNAME\n    DaysOn = ((Get-Date) - $os.LastBootUpTime).Days\n    FreeGB = [math]::Round($c.FreeSpace / 1GB)\n  }\n}\n';
var PS4_H0 = '# health.ps1\n' + PS4_H_LOOK + '$pcs = "OFFICE-PC14", "OFFICE-PC15", "RECEPTION-PC"\n';
var PS4_H1 = '# health.ps1\n' + PS4_H_LOOK + 'function Get-PCHealth {\n  param([Parameter(Mandatory)]$ComputerName)\n  Invoke-Command $ComputerName $look |\n    Select-Object PC, DaysOn, FreeGB\n}\n$pcs = "OFFICE-PC14", "OFFICE-PC15", "RECEPTION-PC"\nGet-PCHealth $pcs';
var PS4_H2 = '# health.ps1\n' + PS4_H_LOOK + 'function Get-PCHealth {\n  param([Parameter(Mandatory)]$ComputerName)\n  $got = Invoke-Command $ComputerName $look -ErrorAction SilentlyContinue\n  foreach ($name in $ComputerName) {\n    $pc = $got | Where-Object PC -eq $name\n    $problem = if (-not $pc) {\n      "No answer"\n    } elseif ($pc.DaysOn -gt 14) {\n      "Restart it"\n    } elseif ($pc.FreeGB -lt 20) {\n      "Nearly full"\n    }\n    [PSCustomObject]@{\n      PC      = $name\n      DaysOn  = $pc.DaysOn\n      FreeGB  = $pc.FreeGB\n      Problem = $problem\n    }\n  }\n}\n$pcs = "OFFICE-PC14", "OFFICE-PC15", "OFFICE-PC16", "RECEPTION-PC"\nGet-PCHealth $pcs';
var PS4_H3 = PS4_H2.replace(/Get-PCHealth \$pcs$/, '$all = Get-PCHealth $pcs\n$all | Export-Csv $HOME\\health.csv -NoTypeInformation\n$bad = @($all | Where-Object Problem)\n"$($bad.Count) of $($all.Count) need a look"\nforeach ($pc in $bad) {\n  "$($pc.PC): $($pc.Problem)"\n}');
var PS4_P_SEND = '$cred = Import-Clixml $PSScriptRoot\\board.xml\n$key = $cred.GetNetworkCredential().Password\n$send = @{\n  Uri         = "https://board.example/api/messages"\n  Method      = "Post"\n  Headers     = @{ Authorization = "Bearer $key" }\n  Body        = @{ text = $text } | ConvertTo-Json\n  ContentType = "application/json"\n}\n';
var PS4_P0 = '# post.ps1\n$c = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'"\n$free = [math]::Round($c.FreeSpace / 1GB)\n$text = "$env:COMPUTERNAME has $free GB free"\n';
var PS4_P1 = PS4_P0 + PS4_P_SEND + 'Invoke-RestMethod @send | Out-Null';
var PS4_P_TRY = 'foreach ($try in 1..3) {\n  try {\n    Invoke-RestMethod @send | Out-Null\n    "Sent on try $try"\n    break\n  } catch {\n    "Try $try failed"\n    if ($try -eq 3) { exit 1 }\n    Start-Sleep -Seconds 60\n  }\n}';
var PS4_P2 = PS4_P0 + PS4_P_SEND + PS4_P_TRY;
var PS4_P3 = PS4_P2.replace('# post.ps1\n', '# post.ps1\nparam([switch]$Install)\nif ($Install) {\n  $run = @{\n    Execute  = "powershell.exe"\n    Argument = "-NoProfile -File $PSCommandPath"\n  }\n  $task = @{\n    TaskName = "Morning report"\n    Action   = New-ScheduledTaskAction @run\n    Trigger  = New-ScheduledTaskTrigger -Daily -At 8:45\n  }\n  Register-ScheduledTask @task\n  return\n}\nStart-Transcript $PSScriptRoot\\post.log -Append\ntry {\n').replace(/try \{\n(\$c = [\s\S]*)$/, function (all, body) { return 'try {\n' + body.replace(/^/gm, '  ') + '\n} finally {\n  Stop-Transcript\n}'; });
var PS4_COPY = '# copy.ps1\ntry {\n  Copy-Item D:\\Photos\\* $HOME\\Pictures -ErrorAction Stop\n  "Copied"\n} catch {\n  "Not copied: $_"\n}';
var PS4_TASK = function (task, file) { return PS3_TASK(task, file).replace('-Daily -At 6pm', '-Daily -At 7am'); };
COURSE_PS.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'ps13', title: 'Ask the web',
    lessons: [
      {
        id: 'ps13l1', title: 'Data from an address', blurb: 'Websites made for programs, and what comes back from them',
        steps: [
          { t: 'learn', h: 'A site with no pages', fig: 'ps-api',
            md: 'Many websites have a second side, made for programs. It’s called an API. There are no pictures or buttons: a script asks at an address, and data comes back.\n\nThe town in these lessons is made up, so this address works in Loop and nowhere else.',
            code: '$api = "https://api.town.example"\nInvoke-RestMethod "$api/weather"' },
          { t: 'learn', h: 'It’s an object already',
            md: 'The site sent JSON, as a line of text. `Invoke-RestMethod` turned it into an object on the way in, so a dot gets at each part, as it does with a file.',
            code: '$api = "https://api.town.example"\n$w = Invoke-RestMethod "$api/weather"\n$w.high\n"It\'ll reach $($w.high) degrees"' },
          { t: 'code', setup: PS4_API, show: true, say: true, q: 'Ask for the weather, and say how likely rain is.',
            md: '`$api` is ready. Show this, with the number from the site:\n\n`Rain: 80%`',
            must: [[/invoke-restmethod|\birm\b/i, 'Ask the site, with `Invoke-RestMethod "$api/weather"`.'], [/\.rain\b/i, 'Take the number from the answer, with `.rain`. It’ll be different tomorrow.']],
            nudge: 'Put the answer in a variable first. Inside a string, an object’s property needs `$( )` round it.',
            hint: '`$w = Invoke-RestMethod "$api/weather"`, then `"Rain: $($w.rain)%"`.',
            sol: '$w = Invoke-RestMethod "$api/weather"\n"Rain: $($w.rain)%"' },
          { t: 'learn', h: 'An answer with five days in it',
            md: 'Some addresses answer with a list. Put it in a variable, and it’s like any other list: count it, sort it, or keep the days you want.',
            code: '$api = "https://api.town.example"\n$week = Invoke-RestMethod "$api/weather/week"\n$week.Count\n$week | Where-Object { $_.rain -lt 30 }' },
          { t: 'learn', h: 'All in one lump',
            md: 'Leave out the variable, and the wet days come through too. In Windows PowerShell, `Invoke-RestMethod` sends a list down the pipe in one piece. `Where-Object` gets a single turn, with all five days at once.\n\nBrackets round the request let the days out one at a time. A variable does the same.',
            code: '$api = "https://api.town.example"\nInvoke-RestMethod "$api/weather/week" |\n  Where-Object { $_.rain -lt 30 }\n(Invoke-RestMethod "$api/weather/week") |\n  Where-Object { $_.rain -lt 30 }' },
          { t: 'choice', q: 'The site sent five days, and this counts 1. Why?', code: 'Invoke-RestMethod "$api/weather/week" |\n  Measure-Object',
            opts: ['The whole list came down the pipe as one thing', 'The site only gives out one day for each request', 'It counted the properties, and not the days', 'Four of the days were wet, so they were left out'], a: 0,
            why: 'It’s the same lump. With brackets round the request, or a variable in between, it says 5.' },
          { t: 'learn', h: 'Which stop? Which street?',
            md: 'Some addresses need to know more before they can answer. Put your questions in a hash table, and give it to `-Body`.\n\nFor a plain request like this one, PowerShell adds them to the end of the address, after a `?`, and looks after the spaces.',
            code: '$api = "https://api.town.example"\n$ask = @{ stop = "Mill Lane" }\nInvoke-RestMethod "$api/buses" -Body $ask' },
          { t: 'blank', q: 'Ask when the bins go out on High Street', code: '$ask = @{ ___ = "High Street" }\nInvoke-RestMethod "$api/bins" -___ $ask', gaps: ['street', 'Body'],
            opts: ['street', 'Body', 'Street?', 'Headers', 'Path'],
            why: 'The site decides what its questions are called. Its own instructions list them, and most sites have a page of those.' },
          { t: 'code', setup: PS4_API, show: true, q: 'Which bus leaves Station first?',
            md: '`$api` is ready. Show the one bus that goes soonest, with its route, where it’s going and the minutes.',
            must: [[/sort-object|\bsort\b/i, 'Let PowerShell find it, with `Sort-Object minutes`. The buses change all day.']],
            mustNot: [[/(invoke-restmethod|\birm)\b[^\n;)]*\|\s*(\n\s*)?sort/i, 'The buses come down the pipe in one lump, so there’s nothing to sort. Put them in a variable first, or put brackets round the request.']],
            nudge: 'Ask about the stop, and put the answer in a variable. Then sort by minutes, and keep the first.',
            hint: '`$buses = Invoke-RestMethod "$api/buses" -Body @{ stop = "Station" }`, then `$buses | Sort-Object minutes | Select-Object -First 1`.',
            sol: '$buses = Invoke-RestMethod "$api/buses" -Body @{ stop = "Station" }\n$buses | Sort-Object minutes | Select-Object -First 1',
            why: 'Weather, buses, exchange rates and parcel deliveries all have sites like this. Most want you to sign up first, and unit 16 shows how to look after the key they give you.' }
        ]
      },
      {
        id: 'ps13l2', title: 'Send something, and cope', blurb: 'Filling in a form from a script, and what to do when the answer is no',
        steps: [
          { t: 'learn', h: 'Get asks, and Post sends',
            md: 'So far you’ve only asked. `-Method Post` sends something for the site to keep, as filling in a form does.\n\nThe town wants JSON, so the report goes through `ConvertTo-Json` first. The answer has the number they gave it.',
            code: '$api = "https://api.town.example"\n$report = @{\n  place   = "Mill Lane"\n  problem = "Broken street light"\n}\n$send = @{\n  Uri         = "$api/reports"\n  Method      = "Post"\n  Body        = $report | ConvertTo-Json\n  ContentType = "application/json"\n}\nInvoke-RestMethod @send' },
          { t: 'learn', h: 'Say what you’re sending', oops: true,
            md: 'JSON is only text. `ContentType` is the label on the parcel, and without it this site won’t open it.\n\nLook at the red text: that’s the site’s own message. Read it before anything else, since it often says how to put things right.',
            code: '$send = @{\n  Uri    = "https://api.town.example/reports"\n  Method = "Post"\n  Body   = \'{ "place": "Mill Lane" }\'\n}\nInvoke-RestMethod @send' },
          { t: 'code', asScript: true, setup: '@script report.ps1', q: 'Tell the town about a pothole on High Street.',
            md: 'The report’s written. Two lines are missing from what’s sent: how it goes, and what’s in it.', starter: '# report.ps1\n$report = @{\n  place   = "High Street"\n  problem = "Pothole"\n}\n$send = @{\n  Uri         = "https://api.town.example/reports"\n  ContentType = "application/json"\n}\nInvoke-RestMethod @send',
            must: [[/convertto-json/i, 'The label says JSON, so what’s inside has to be JSON: `$report | ConvertTo-Json`.']],
            nudge: 'Add `Method` and `Body` to the hash table.',
            hint: '`Method = "Post"` and `Body = $report | ConvertTo-Json`.',
            sol: '# report.ps1\n$report = @{\n  place   = "High Street"\n  problem = "Pothole"\n}\n$send = @{\n  Uri         = "https://api.town.example/reports"\n  Method      = "Post"\n  Body        = $report | ConvertTo-Json\n  ContentType = "application/json"\n}\nInvoke-RestMethod @send' },
          { t: 'learn', h: 'What the number means', oops: true,
            md: 'Every answer has a number. You only see it when something’s wrong.\n\n- **200** or **201**: fine\n- **400**: it couldn’t make sense of what you asked\n- **401**: it doesn’t know who you are\n- **404**: there’s nothing at that address\n- **429**: you’re asking too often\n- **500** or **503**: the trouble’s at their end',
            code: '$api = "https://api.town.example"\nInvoke-RestMethod "$api/buses?stop=Moon"' },
          { t: 'choice', q: 'A script that worked yesterday gets 503 this morning. What should you do?',
            opts: ['Wait a while, and then run it again', 'Check the spelling of the address in the script', 'Look for a mistake in the JSON that it sends', 'Ask the site for a new key, and put that in'], a: 0,
            why: 'Numbers in the 400s say look at what you sent. Numbers in the 500s say it’s them: busy, or broken. Your script can’t mend that, and it can try again.' },
          { t: 'learn', h: 'Catch, and ask for the number',
            md: 'An error from a site goes straight to `catch`, with no need for `-ErrorAction Stop`. Inside, the answer is in `$_.Exception.Response`, and `[int]` turns its status into the number.\n\n`-in` asks whether something’s one of a list.',
            code: '$api = "https://api.town.example"\ntry {\n  Invoke-RestMethod "$api/buses?stop=Moon"\n} catch {\n  $answer = $_.Exception.Response\n  $code = [int]$answer.StatusCode\n  if ($code -in 400, 404) { "No such stop" }\n}' },
          { t: 'code', asScript: true, setup: '@script bus.ps1', show: true, say: true, q: 'Write `Get-Bus`, which doesn’t panic about a stop that isn’t there.',
            md: '- With a real stop, it hands back the buses.\n- With one that the site doesn’t know, it shows `No stop called Moon`.\n- Any other trouble should still show as an error.', starter: '# bus.ps1\n$api = "https://api.town.example"\nfunction Get-Bus {\n  param($Stop)\n  Invoke-RestMethod "$api/buses" -Body @{ stop = $Stop }\n}\nGet-Bus Moon',
            must: [[/\btry\b[\s\S]*\bcatch\b/i, 'Put the request in `try`, and what to do about a 404 in `catch`.'], [/404/, 'Only a 404 means there’s no such stop. Look at the number before you say so.'], [/\bthrow\b|write-error/i, 'If it’s any number but 404, send the error on, with `throw`.']],
            also: [[PS3_LOAD('bus') + '$b = Get-Bus "Mill Lane"; $b | Select-Object route, minutes', '`Get-Bus "Mill Lane"` should still hand back its buses.'], ['@web down\ntry { . .\\bus.ps1 2>$null | Out-Null } catch { }; $b = $null; try { $b = Get-Bus "Mill Lane" 2>$null } catch { }; "[$b]"', 'When the site’s down, that isn’t “No stop called”. If it’s any number but 404, send the error on with `throw`.']],
            nudge: 'In `catch`, get the number, and use `if` and `else`. On its own, `throw` sends the same error on.',
            hint: 'In `catch`: `$code = [int]$_.Exception.Response.StatusCode`, then `if ($code -eq 404) { "No stop called $Stop" } else { throw }`.',
            sol: '# bus.ps1\n$api = "https://api.town.example"\nfunction Get-Bus {\n  param($Stop)\n  try {\n    Invoke-RestMethod "$api/buses" -Body @{ stop = $Stop }\n  } catch {\n    $code = [int]$_.Exception.Response.StatusCode\n    if ($code -eq 404) {\n      "No stop called $Stop"\n    } else {\n      throw\n    }\n  }\n}\nGet-Bus Moon' },
          { t: 'learn', h: 'A file, just as it is',
            md: 'For a file, or a page as plain text, there’s `Invoke-WebRequest`. `-OutFile` says where to save it.\n\nGive it `-UseBasicParsing` every time. Without it, Windows PowerShell may run code that it finds in a web page. Since December 2025 it stops and asks first, and a script on a schedule would wait there for ever.',
            code: '$url = "https://api.town.example/map.pdf"\n$get = @{ Uri = $url; OutFile = "map.pdf" }\nInvoke-WebRequest @get -UseBasicParsing\nGet-Item map.pdf | Select-Object Name, Length' },
          { t: 'choice', q: 'You want tomorrow’s temperature from a site that answers in JSON. Which command saves you the most work?',
            opts: ['`Invoke-RestMethod`', '`Invoke-WebRequest`', '`ConvertFrom-Json`', '`Test-NetConnection`'], a: 0, mono: true,
            why: 'It asks, and turns the JSON into objects. With `Invoke-WebRequest` you’d take the text out of `Content`, then convert it yourself.' }
        ]
      },
      {
        id: 'ps13l3', title: 'Build: the morning note', blurb: 'Weather, bins and buses in one small file, ready before breakfast', build: true,
        steps: [
          { t: 'learn', h: 'Three sites’ worth, in five lines',
            md: 'You’ll write note.ps1. It asks the town about the weather, the bins and the bus, and leaves a short note on the desktop.\n\n`irm` is short for `Invoke-RestMethod`, for typing at the prompt.\n\nThe bins’ date arrives as text, year first. `[datetime]` makes a date of it, and a date knows which day of the week it is.',
            code: '$api = "https://api.town.example"\n$ask = @{ street = "Mill Lane" }\n$bin = irm "$api/bins" -Body $ask\n$bin\n([datetime]$bin.next).DayOfWeek' },
          { t: 'code', asScript: true, setup: '@script note.ps1', show: true, say: true, only: true, q: 'Stage 1. The weather, and the bins for Mill Lane.',
            md: 'The first request is done. Show two lines, with what the site says:\n\n`Now 7 degrees, and 9 later`\n\n`Bins: green, on Thursday`', starter: PS4_N0,
            must: [[/\/bins/i, 'Ask the site about the bins too: `"$api/bins"`, with the street in `-Body`.'], [/dayofweek|tostring\(\s*["']dddd|-format\s+["']?dddd/i, 'Work out the day from the date, with `[datetime]` and `.DayOfWeek`. Next week it won’t be the same.']],
            nudge: 'The weather has `now` and `high`. The bins have `colour` and `next`.',
            hint: '`$bin = Invoke-RestMethod "$api/bins" -Body @{ street = "Mill Lane" }`, then `$day = ([datetime]$bin.next).DayOfWeek`.',
            sol: PS4_N1 },
          { t: 'code', asScript: true, carry: true, setup: '@script note.ps1', show: true, say: true, only: true, q: 'Stage 2. Some advice, and the next two buses.',
            md: 'After the two lines you have:\n\n- If the chance of rain is 50% or more, show `Take an umbrella`.\n- Show the first two buses from Mill Lane, like this: `Bus 4 to Station: 6 min`', starter: PS4_N1,
            must: [[/\bif\s*\([^)]*\.rain/i, 'Decide about the umbrella with `if ($w.rain -ge 50)`, so that it isn’t there on a dry day.'], [/\/buses/i, 'Ask the site for the buses: `"$api/buses"`, with the stop in `-Body`.']],
            nudge: 'Each bus has `route`, `to` and `minutes`. `Select-Object -First 2` keeps two of them.',
            hint: '`$buses = Invoke-RestMethod "$api/buses" -Body @{ stop = "Mill Lane" }`, then `foreach ($b in $buses | Select-Object -First 2) { "Bus $($b.route) to $($b.to): $($b.minutes) min" }`.',
            sol: PS4_N2 },
          { t: 'code', asScript: true, carry: true, setup: '@script note.ps1', q: 'Stage 3. Save the note, and cope with a morning when the site’s down.',
            md: '- The note goes in today.txt on the desktop, `$HOME\\Desktop\\today.txt`, and not on the screen.\n- If any request fails, the file has just one line: `The town\'s site isn\'t answering`\n- Each morning’s note takes the place of the last one.', starter: PS4_N2,
            must: [[/\btry\b[\s\S]*\bcatch\b/i, 'Put the requests in `try`, and what to write when they fail in `catch`.']],
            also: [['& $HOME\\note.ps1; (Get-Content $HOME\\Desktop\\today.txt).Count', 'Run twice, it should still be one note. `Set-Content` replaces what was there.'], ['@web down\n& $HOME\\note.ps1; Get-Content $HOME\\Desktop\\today.txt', 'When the site’s down, today.txt should have the one line that says so, and nothing left from before.']],
            nudge: 'Put everything that makes the note in a function. Then `$note = Get-Note` in `try` catches all of its lines, or none of them.',
            hint: '`function Get-Note { … }` round the lines you have, then `try { $note = Get-Note } catch { $note = "The town\'s site isn\'t answering" }`, then `Set-Content $HOME\\Desktop\\today.txt $note`.',
            sol: PS4_N3,
            why: 'Put that on the schedule for seven in the morning, as you did with the backup, and it’s there when you sit down.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'ps14', title: 'Inside Windows',
    lessons: [
      {
        id: 'ps14l1', title: 'Ask Windows about itself', blurb: 'Its make, its drives and how long it’s been on, as objects',
        steps: [
          { t: 'learn', h: 'Windows knows what it’s running on',
            md: 'Windows can describe the PC it’s running on: the make, the memory, the drives, the serial number. Each kind of thing has a class, with a name that starts Win32.\n\n`Get-CimInstance` asks for one. CIM is the name of the standard that these classes follow.',
            code: 'Get-CimInstance Win32_ComputerSystem\n(Get-CimInstance Win32_BIOS).SerialNumber' },
          { t: 'learn', h: 'More than it shows you',
            md: 'The table has a few of the facts. The object has many more, and `Select-Object *` shows them all.\n\n`LastBootUpTime` is when Windows last started. Take it from now, and you have how long it’s been on.',
            setup: '@up 25/11/2026 08:31:05', code: '$os = Get-CimInstance Win32_OperatingSystem\n$os.Caption\n$os.LastBootUpTime\n((Get-Date) - $os.LastBootUpTime).Days' },
          { t: 'code', asScript: true, setup: '@up 25/11/2026 08:31:05\n@script uptime.ps1', show: true, say: true, only: true, q: 'Write a script that says when a restart is due.',
            md: 'Show how long the PC’s been on, in whole days, like this: `On for 14 days`\n\nIf that’s more than 7, show `Time for a restart` as well.', starter: '# uptime.ps1\n$os = Get-CimInstance Win32_OperatingSystem\n',
            must: [[/lastbootuptime/i, 'Work it out from `$os.LastBootUpTime`.'], [/\bif\s*\(/i, 'Ask with `if`, so that it only says so when it’s true.']],
            also: [['@up 08/12/2026 07:45:00\n& $HOME\\uptime.ps1', 'On a PC that was restarted yesterday, it should say how many days, and nothing about a restart.']],
            nudge: 'Take the start time from `Get-Date`. The answer has `.Days`.',
            hint: '`$days = ((Get-Date) - $os.LastBootUpTime).Days`, `"On for $days days"`, `if ($days -gt 7) { "Time for a restart" }`.',
            sol: '# uptime.ps1\n$os = Get-CimInstance Win32_OperatingSystem\n$days = ((Get-Date) - $os.LastBootUpTime).Days\n"On for $days days"\nif ($days -gt 7) {\n  "Time for a restart"\n}' },
          { t: 'learn', h: 'What kind of drive is it?',
            md: 'There’s a memory stick in this PC. Windows gives each kind of drive a number:\n\n- **2**: one you can take out\n- **3**: a drive inside the PC\n- **4**: a folder on the network\n- **5**: a CD or DVD\n\nPlenty of classes answer in numbers like these. Microsoft’s page about each class says what they mean.',
            setup: '@disk E: | 2 | SAM-USB | 31457280000 | 29360128000', code: '$disks = Get-CimInstance Win32_LogicalDisk\n$disks | Format-Table DeviceID, DriveType' },
          { t: 'learn', h: 'A filter with rules of its own', oops: true,
            md: '`-Filter` has Windows do the choosing before anything’s sent back. It’s an older language, so a test is written with `=`, and never `-eq`.\n\nText goes in single quotes, inside the double ones: `"DeviceID=\'C:\'"`.',
            setup: '@disk E: | 2 | SAM-USB | 31457280000 | 29360128000', code: '$ask = @{ ClassName = "Win32_LogicalDisk" }\nGet-CimInstance @ask -Filter "DriveType=2"\nGet-CimInstance @ask -Filter "DriveType -eq 2"' },
          { t: 'choice', q: 'Which one finds only the drives inside the PC?',
            opts: ['`-Filter "DriveType=3"`', '`-Filter "DriveType -eq 3"`', '`-Filter { DriveType = 3 }`', '`-Filter "$_.DriveType=3"`'], a: 0, mono: true,
            why: 'Name, sign, value, all in one string. `Where-Object { $_.DriveType -eq 3 }` works too: it fetches every drive, then PowerShell chooses.' },
          { t: 'learn', h: 'Bytes here, kilobytes there',
            md: 'Drive sizes are in bytes, and so is `TotalPhysicalMemory`. Free memory is in kilobytes. Nothing on the screen says so.\n\nDividing kilobytes by 1MB gives gigabytes. When a number looks a thousand times too small, this is usually why.',
            code: '$os = Get-CimInstance Win32_OperatingSystem\n$os.FreePhysicalMemory\n[math]::Round($os.FreePhysicalMemory / 1MB, 1)' },
          { t: 'code', asScript: true, setup: '@script pc.ps1', show: true, q: 'Make one object that describes this PC.',
            md: 'Give it four properties:\n\n- `Name` and `Model`, from Win32_ComputerSystem\n- `Serial`, from Win32_BIOS\n- `FreeGB`: the space on C, as a whole number of gigabytes', starter: '# pc.ps1\n$pc = Get-CimInstance Win32_ComputerSystem\n$bios = Get-CimInstance Win32_BIOS\n$c = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'"\n',
            nudge: 'The three requests are done. The space is `$c.FreeSpace`, in bytes.',
            hint: '`[PSCustomObject]@{ Name = $pc.Name; Model = $pc.Model; Serial = $bios.SerialNumber; FreeGB = [math]::Round($c.FreeSpace / 1GB) }`',
            sol: '# pc.ps1\n$pc = Get-CimInstance Win32_ComputerSystem\n$bios = Get-CimInstance Win32_BIOS\n$c = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'"\n[PSCustomObject]@{\n  Name   = $pc.Name\n  Model  = $pc.Model\n  Serial = $bios.SerialNumber\n  FreeGB = [math]::Round($c.FreeSpace / 1GB)\n}',
            why: 'Older scripts ask with `Get-WmiObject`. The classes are the same ones, and it isn’t in PowerShell 7, so use `Get-CimInstance` in anything new.' }
        ]
      },
      {
        id: 'ps14l2', title: 'The registry', blurb: 'Where Windows keeps its settings, and how to change one safely',
        steps: [
          { t: 'learn', h: 'A tree of settings', fig: 'ps-registry',
            md: 'The registry holds the settings of Windows and of most programs. PowerShell shows it as if it were drives. **HKCU:** is yours, and **HKLM:** is the whole PC’s.\n\nKeys are like folders. Inside a key are values, each with a name and what it’s set to.',
            code: '$win = "HKCU:\\Software\\Microsoft\\Windows"\nGet-ChildItem $win\\CurrentVersion' },
          { t: 'learn', h: 'Read one of them',
            md: '`Get-ItemProperty` shows every value in a key, and `Get-ItemPropertyValue` gives just the one you name.\n\nThis key is about colours. 1 means programs use light ones, and 0 means dark. For a list of the names alone, ask for the key’s `Property`.',
            code: '$win = "HKCU:\\Software\\Microsoft\\Windows"\n$cv = "$win\\CurrentVersion"\n$look = "$cv\\Themes\\Personalize"\n(Get-Item $look).Property\nGet-ItemPropertyValue $look AppsUseLightTheme' },
          { t: 'code', setup: PS4_KEYS, show: true, q: 'What does PhotoSync run, when Sam signs in?',
            md: 'The `Run` key lists what Windows starts at sign-in: a value for each program, with the command that starts it.\n\n`$cv` is ready, and it’s the CurrentVersion key from the last card. Show what PhotoSync is set to, and nothing else.',
            must: [[/\\run\b/i, 'Look in the `Run` key: `$cv\\Run`.']],
            nudge: 'It’s one value from one key.',
            hint: '`Get-ItemPropertyValue $cv\\Run PhotoSync`',
            sol: 'Get-ItemPropertyValue $cv\\Run PhotoSync' },
          { t: 'learn', h: 'Save it before you touch it',
            md: 'The registry has no undo, and Microsoft warns that a wrong change can stop Windows from working. So save the key first.\n\n`reg export` writes it to a file, and `reg import` puts it back. This is an older program, so there’s no colon after HKCU.',
            code: '$ms = "HKCU\\Software\\Microsoft"\n$cv = "$ms\\Windows\\CurrentVersion"\nreg export "$cv\\Themes" themes.reg\nGet-Item themes.reg | Select-Object Name' },
          { t: 'learn', h: 'Lights off',
            md: 'With `Set-ItemProperty` you give the key, the name and the new value. Here `$look` is the key about colours.\n\nMany programs change at once. Some settings wait until Explorer’s restarted, or you’ve signed out and in.',
            setup: PS4_KEYS, code: 'Get-ItemPropertyValue $look AppsUseLightTheme\nSet-ItemProperty $look AppsUseLightTheme 0\nGet-ItemPropertyValue $look AppsUseLightTheme' },
          { t: 'code', setup: PS4_KEYS, q: 'Have Explorer show the endings of file names.',
            md: 'Windows hides them, so notes.txt looks like notes, and so does notes.txt.exe.\n\n- The key is `$cv\\Explorer\\Advanced`\n- The value is `HideFileExt`. It’s 1, and it should be 0.',
            nudge: 'The key, the name, then the new value.',
            hint: '`Set-ItemProperty $cv\\Explorer\\Advanced HideFileExt 0`',
            sol: 'Set-ItemProperty $cv\\Explorer\\Advanced HideFileExt 0',
            why: 'It’s worth doing on your own PC, where Explorer’s View menu does the same. A harmful file often counts on you not seeing its real ending.' },
          { t: 'learn', h: 'A key for your own tools',
            md: 'Your scripts can keep settings here too. `New-Item` makes a key, and `Set-ItemProperty` makes a value if it isn’t there.\n\nA number is kept as a number, and text as text.',
            code: 'New-Item HKCU:\\Software\\SamTools | Out-Null\n$mine = "HKCU:\\Software\\SamTools"\nSet-ItemProperty $mine Folder "C:\\Tools"\nSet-ItemProperty $mine KeepDays 14\n(Get-ItemProperty $mine).KeepDays + 1' },
          { t: 'learn', h: 'Not yours to change', oops: true,
            md: 'Anyone can read most of HKLM:, and only an administrator can change it. That’s a good thing. A program that Sam runs can’t set itself up to start for everybody else.',
            code: '$win = "HKLM:\\Software\\Microsoft\\Windows"\n$run = "$win\\CurrentVersion\\Run"\n(Get-Item $run).Property\nSet-ItemProperty $run Tea "tea.exe"' },
          { t: 'choice', q: 'A forum says one line will speed up your PC. It changes a value in HKLM:, so it wants an administrator. What’s the first thing to do?',
            opts: ['Find out what that value is for', 'Run it, then restart the PC to see if it’s any faster', 'Change HKCU: to be safe, using the same path and name', 'Delete the key, so that Windows makes a new one'], a: 0,
            why: 'Look it up on Microsoft’s own site. If it still seems worth trying, export the key, and note what the value was before.' }
        ]
      },
      {
        id: 'ps14l3', title: 'Build: a report on this PC', blurb: 'Facts, and what starts with Windows, on a page you can send', build: true,
        steps: [
          { t: 'learn', h: 'What you’d want to know first',
            md: 'Somebody says their PC is slow. You’ll write report.ps1, which gathers what you’d ask about: how full it is, how long it’s been on, and what starts with it.\n\nBy the end it’s a page that opens in any browser.',
            code: 'Get-CimInstance Win32_OperatingSystem |\n  Select-Object Caption, LastBootUpTime' },
          { t: 'code', asScript: true, setup: '@up 25/11/2026 08:31:05\n@script report.ps1', show: true, q: 'Stage 1. Four facts, as one object.',
            md: 'Put an object in `$facts`, and show it. It has:\n\n- `Name`: this PC’s name\n- `System`: the Windows it runs, from `Caption`\n- `DaysOn`: whole days since it started\n- `FreeGB`: space on C, in whole gigabytes', starter: PS4_R0,
            must: [[/\$facts\s*=/i, 'Put the object in `$facts`. The next stages use it.']],
            nudge: '`$env:COMPUTERNAME` is the name. The rest is in `$os` and `$c`.',
            hint: '`DaysOn = ((Get-Date) - $os.LastBootUpTime).Days` and `FreeGB = [math]::Round($c.FreeSpace / 1GB)`, in `$facts = [PSCustomObject]@{ }`.',
            sol: PS4_R1 },
          { t: 'code', asScript: true, carry: true, setup: '@up 25/11/2026 08:31:05\n@script report.ps1', show: true, q: 'Stage 2. List what starts when somebody signs in.',
            md: 'There’s a Run key in HKCU: and another in HKLM:, both at `\\Software\\Microsoft\\Windows\\CurrentVersion\\Run`.\n\n- For each value in each key, make an object with `Starts` (its name) and `From` (`HKCU:` or `HKLM:`).\n- Keep them in `$starts`, and show those in place of `$facts`.\n\nShow both, and PowerShell tries to fit the second lot into the first one’s columns. You get blank lines.', starter: PS4_R1,
            must: [[/\$starts\b/i, 'Keep the list in `$starts`. The next stage needs it.'], [/hkcu:/i, 'Look in Sam’s own key, `HKCU:`.'], [/hklm:/i, 'Look in the whole PC’s key as well, `HKLM:`.']],
            nudge: 'It’s a loop inside a loop: for each of the two, then for each name in the key’s `Property`.',
            hint: '`$starts = foreach ($hive in "HKCU:", "HKLM:") { foreach ($name in (Get-Item "$hive\\Software\\…\\Run").Property) { [PSCustomObject]@{ Starts = $name; From = $hive } } }`',
            sol: PS4_R2 },
          { t: 'learn', h: 'A page anyone can open',
            md: '`ConvertTo-Html` makes a web page of objects, with a table in it. `-Fragment` gives only the table, so that you can put it in a page with something else.\n\n`-As List` writes one property to a line, which suits a single object. `-PreContent` goes above the table.',
            setup: '@files', code: '$files = Get-ChildItem Documents -File\n$files | ConvertTo-Html Name, Length -Fragment' },
          { t: 'code', asScript: true, carry: true, setup: '@up 25/11/2026 08:31:05\n@script report.ps1', q: 'Stage 3. Turn it into a page called report.html.',
            md: '- The facts come first, as a list, then a table of what starts.\n- The page’s title is `PC report`.\n- It’s saved as `$HOME\\report.html`, and nothing’s shown on the screen.', starter: PS4_R2,
            must: [[/-title/i, 'Give the page its title, with `-Title "PC report"`.'], [/-fragment/i, 'Make the facts a `-Fragment`, or there’ll be one page inside another.']],
            also: [['(& $HOME\\report.ps1 | Measure-Object).Count', 'Nothing should be shown now. Take out the line that shows `$starts`.']],
            nudge: 'Make the list of facts first, and keep it in a variable. Then it can go above the table, with `-PreContent`.',
            hint: '`$top = $facts | ConvertTo-Html -As List -Fragment`, then `$starts | ConvertTo-Html -Title "PC report" -PreContent $top | Set-Content $HOME\\report.html`.',
            sol: PS4_R3,
            why: 'To see it, `Invoke-Item $HOME\\report.html` opens it in your browser. The same few lines work for any objects you have.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'ps15', title: 'Many PCs, many jobs',
    lessons: [
      {
        id: 'ps15l1', title: 'Run it over there', blurb: 'One command, on as many PCs as you like, and what comes back',
        steps: [
          { t: 'learn', h: 'Without leaving your chair', fig: 'ps-remote',
            md: '`Invoke-Command` takes a PC’s name and a script block, the lines in the curly brackets. The lines run on that PC, and you get what they hand back.\n\nYou need an account that’s an administrator there. It’s ready to use on Windows Server, and other PCs need `Enable-PSRemoting` run on them once. This window belongs to the practice office’s IT administrator.',
            setup: '@admin\n@fleet', code: 'Invoke-Command OFFICE-PC15 {\n  Get-CimInstance Win32_ComputerSystem |\n    Select-Object Name, Model\n}' },
          { t: 'learn', h: 'Three at once', oops: true,
            md: 'Give it several names, and it asks them all at the same time, up to 32 of them. Each answer has `PSComputerName`, so you can tell whose it is.\n\nOFFICE-PC16 is asleep. That’s one error, and the other two still answer.',
            setup: '@admin\n@fleet', code: '$pcs = "OFFICE-PC15", "OFFICE-PC16",\n  "RECEPTION-PC"\nInvoke-Command $pcs { Get-Service Spooler } |\n  Select-Object PSComputerName, Status' },
          { t: 'code', setup: '@admin\n@fleet', show: true, q: 'Which model is each of the two PCs?',
            md: 'Ask OFFICE-PC15 and RECEPTION-PC. Show `PSComputerName` and `Model` for each.',
            must: [[/invoke-command|\bicm\b|-computername/i, 'Ask the other PCs, with `Invoke-Command`. Without it, you’re asking this one.']],
            nudge: 'The class is Win32_ComputerSystem. Choose the columns out here, after the closing bracket.',
            hint: '`Invoke-Command OFFICE-PC15, RECEPTION-PC { Get-CimInstance Win32_ComputerSystem } | Select-Object PSComputerName, Model`',
            sol: 'Invoke-Command OFFICE-PC15, RECEPTION-PC {\n  Get-CimInstance Win32_ComputerSystem\n} | Select-Object PSComputerName, Model' },
          { t: 'learn', h: 'Your variables stay at home',
            md: 'The lines run in a PowerShell on the other PC, and it’s never heard of your variables. There’s no error: `$days` is simply empty over there.\n\nPut `$using:` in front of the name, and its value goes along with the lines.',
            setup: '@admin\n@fleet', code: '$days = 14\nInvoke-Command OFFICE-PC15 { "On $days days" }\nInvoke-Command OFFICE-PC15 {\n  "On $using:days days"\n}' },
          { t: 'code', setup: '@admin\n@fleet\n@var $days = 14', show: true, say: true, q: 'Which PC has been on for more than `$days` days?',
            md: '`$days` is ready, in this window. Ask OFFICE-PC15 and RECEPTION-PC. One that’s been on for longer should say so, like this, and the other should say nothing:\n\n`OFFICE-PC15: 42 days`',
            must: [[/invoke-command|\bicm\b|-computername/i, 'Ask the other PCs, with `Invoke-Command`.'], [/\$using:days\b/i, 'Take the limit from this window’s `$days`, with `$using:days`.']],
            nudge: 'Inside the script block, work out the days from `LastBootUpTime`, then ask with `if`. The PC’s own name is `$env:COMPUTERNAME`, and a colon after it in a string means it needs `$( )`.',
            hint: 'In the script block: `$os = Get-CimInstance Win32_OperatingSystem`, `$on = ((Get-Date) - $os.LastBootUpTime).Days`, `if ($on -gt $using:days) { "$($env:COMPUTERNAME): $on days" }`.',
            sol: 'Invoke-Command OFFICE-PC15, RECEPTION-PC {\n  $os = Get-CimInstance Win32_OperatingSystem\n  $on = ((Get-Date) - $os.LastBootUpTime).Days\n  if ($on -gt $using:days) {\n    "$($env:COMPUTERNAME): $on days"\n  }\n}' },
          { t: 'learn', h: 'What comes back is a copy', oops: true,
            md: 'The service is still on the other PC. What you have is a copy of its facts, so its properties are there and its methods aren’t.\n\nDo the work over there, inside the script block, and bring home only the answer.',
            setup: '@admin\n@fleet', code: '$s = Invoke-Command RECEPTION-PC {\n  Get-Service Spooler\n}\n$s.Status\n$s.Stop()' },
          { t: 'choice', q: 'You want to delete some old files on RECEPTION-PC. Where should `Remove-Item` go?',
            opts: ['Inside the script block', 'After the closing bracket, with a pipe', 'In a second command, which is given the copies', 'Outside, with `$using:` in front of each file’s name'], a: 0,
            why: 'Outside, it would look for those paths on your own PC. The best thing that could happen is that it finds nothing.' },
          { t: 'learn', h: 'Stay connected',
            md: 'Each `Invoke-Command` with a name connects, runs and forgets. For several in a row, `New-PSSession` opens a connection that stays, and remembers its variables.\n\nClose it with `Remove-PSSession`. It’s using memory over there.',
            setup: '@admin\n@fleet', code: '$s = New-PSSession RECEPTION-PC\nInvoke-Command -Session $s {\n  $os = Get-CimInstance Win32_OperatingSystem\n}\nInvoke-Command -Session $s { $os.Caption }\nRemove-PSSession $s' },
          { t: 'blank', q: 'Connect once, use it, then close it', code: '$s = ___-PSSession OFFICE-PC15\nInvoke-Command -___ $s { Get-Service Spooler }\n___-PSSession $s', gaps: ['New', 'Session', 'Remove'],
            opts: ['New', 'Session', 'Remove', 'Start', 'ComputerName', 'Stop'],
            why: 'One connection, for as many commands as you need. An open session is a thing you made, so `Remove` it when you’ve finished.' }
        ]
      },
      {
        id: 'ps15l2', title: 'Side by side', blurb: 'Slow things at the same time, instead of one after another',
        steps: [
          { t: 'learn', h: 'How long does it take?',
            md: '`Measure-Command` runs a script block and says how long it took. The town counts its traffic when you ask, which takes four seconds a road. Three roads, one after another, take twelve.\n\nLoop doesn’t keep you waiting. The practice PC’s own clock moves on instead.',
            code: '$api = "https://api.town.example"\n$time = Measure-Command {\n  foreach ($r in "north", "bridge", "east") {\n    Invoke-RestMethod "$api/traffic/$r"\n  }\n}\n$time.TotalSeconds' },
          { t: 'learn', h: 'In the background', fig: 'ps-jobs',
            md: '`Start-Job` hands a script block to another PowerShell, out of sight, and gives you your prompt straight back.\n\n`Wait-Job` waits for it to finish, and `Receive-Job` hands over what it found.',
            code: '$job = Start-Job {\n  irm https://api.town.example/traffic/north\n}\n$job.State\n"Something else, meanwhile"\n$job | Wait-Job | Out-Null\nReceive-Job $job | Select-Object road, minutes' },
          { t: 'blank', q: 'Wait for the job, get its answer, then tidy it away', code: '$job | ___-Job | Out-Null\n___-Job $job\n___-Job $job', gaps: ['Wait', 'Receive', 'Remove'],
            opts: ['Wait', 'Receive', 'Remove', 'Stop', 'Get'],
            why: 'A finished job stays in the list, with its answer, until you remove it or close the window.' },
          { t: 'learn', h: 'You only get it once',
            md: '`Receive-Job` hands over the answer and lets go of it, so asking twice gives nothing the second time. Put it in a variable, or add `-Keep`.\n\n`Get-Job` lists the jobs. The numbers go up in twos, because each one has another job inside that does the work.',
            code: '$a = Start-Job { "Done" }\n$b = Start-Job { "Done too" }\nGet-Job | Wait-Job | Select-Object Id, State\nReceive-Job $a\nReceive-Job $a\nReceive-Job $b -Keep\nReceive-Job $b' },
          { t: 'code', asScript: true, setup: '@script traffic.ps1', show: true, q: 'Ask about the three roads at the same time.',
            md: 'At the moment it takes twelve seconds. Start a job for each road, then wait for them all.\n\nShow each road’s `road` and `minutes`, and leave no jobs behind.', starter: '# traffic.ps1\n$api = "https://api.town.example"\nforeach ($r in "north", "bridge", "east") {\n  Invoke-RestMethod "$api/traffic/$r"\n}',
            must: [[/start-job|\bsajb\b/i, 'Start each one with `Start-Job { }`, so that the next doesn’t have to wait.'], [/\$using:/i, 'A job is another PowerShell, so your variables need `$using:` in there too.']],
            mustNot: [[/start-job[^\n]*\|\s*(wait-job|receive-job)/i, 'That waits for each job before it starts the next, so it’s no faster. Start all three, then wait.']],
            also: [['(Get-Date).Second -lt 32', 'It works, and it takes as long as it did before. Start all three jobs, and only then wait for them.']],
            nudge: '`$jobs = foreach ( ) { }` keeps every job that’s started. Then wait for them, and receive, in one go.',
            hint: '`$jobs = foreach ($r in "north", "bridge", "east") { Start-Job { Invoke-RestMethod "$using:api/traffic/$using:r" } }`, then `$jobs | Wait-Job | Receive-Job | Select-Object road, minutes`, then `$jobs | Remove-Job`.',
            sol: '# traffic.ps1\n$api = "https://api.town.example"\n$jobs = foreach ($r in "north", "bridge", "east") {\n  Start-Job {\n    Invoke-RestMethod "$using:api/traffic/$using:r"\n  }\n}\n$jobs | Wait-Job | Receive-Job |\n  Select-Object road, minutes\n$jobs | Remove-Job',
            why: 'It takes under six seconds now: the slowest road, and a moment to start each job.' },
          { t: 'learn', h: 'Trouble you don’t see', oops: true,
            md: 'An error in a job is kept with its answer. You see it when you receive the job, and not before, so always receive them.\n\nLook at the path. A job doesn’t start in your folder: it starts in Documents. Give it whole paths.',
            setup: '@files', code: '$job = Start-Job { Get-Item todo.txt }\n$job | Wait-Job | Select-Object State\nReceive-Job $job' },
          { t: 'learn', h: 'When it isn’t worth it',
            md: 'Every job starts a new PowerShell, which takes about a second. For something quick, that’s far longer than doing it.\n\nJobs earn their keep when each piece is slow, and when none of them needs an answer from another.',
            code: '$plain = Measure-Command { 1 + 1 }\n$inJob = Measure-Command {\n  Start-Job { 1 + 1 } | Wait-Job | Receive-Job\n}\n$plain.TotalSeconds\n$inJob.TotalSeconds' },
          { t: 'choice', q: 'Which of these is worth running as jobs, side by side?',
            opts: ['Downloading five big files from five sites', 'Renaming 200 photos that are all in one folder', 'Finding the total of a column in a CSV file', 'Making a folder, then copying a file into it'], a: 0,
            why: 'Each download is slow, and spends its time waiting for somebody else. The others are quick, or have to happen in order.' },
          { t: 'choice', q: 'You need the free space on 30 office PCs. Is it a good idea to start 30 jobs?',
            opts: ['No: `Invoke-Command` already asks them all at once', 'Yes: they’d be asked one after another otherwise', 'No: only three jobs can be running at any one time', 'Yes: jobs are the only way to reach other PCs'], a: 0,
            why: 'Give it all the names in one go. It’s when you put it in a loop, one PC at a time, that it gets slow.' }
        ]
      },
      {
        id: 'ps15l3', title: 'Build: every PC before nine', blurb: 'The whole office checked by one command, with a list of what needs doing', build: true,
        steps: [
          { t: 'learn', h: 'Lines to run later',
            md: 'You’ll write health.ps1, which looks at every PC in the office and says which ones need attention.\n\nA script block can go in a variable, like anything else. Nothing runs until you use it. That keeps the part that runs over there apart from the rest.',
            setup: '@admin\n@fleet', code: '$look = {\n  $os = Get-CimInstance Win32_OperatingSystem\n  $os.Caption\n}\nInvoke-Command RECEPTION-PC $look' },
          { t: 'code', asScript: true, setup: PS4_IT + '@script health.ps1', show: true, q: 'Stage 1. Write `Get-PCHealth`, which takes the names of some PCs.',
            md: '`$look` is ready, and so is the list of PCs.\n\n- `$ComputerName` has to be given. It can be one name, or several.\n- It hands back `PC`, `DaysOn` and `FreeGB` for each, and nothing else.\n\nThen use it on `$pcs`.', starter: PS4_H0,
            must: [[/function\s+get-pchealth/i, 'Make it a function called `Get-PCHealth`.'], [/mandatory/i, 'Put `[Parameter(Mandatory)]` in front of `$ComputerName`.']],
            also: [['. .\\health.ps1 | Out-Null; Get-PCHealth OFFICE-PC15', '`Get-PCHealth OFFICE-PC15` should ask that one PC only.']],
            nudge: '`Invoke-Command` takes the names, then the script block. The copies have two extra columns, which `Select-Object` leaves behind.',
            hint: '`function Get-PCHealth { param([Parameter(Mandatory)]$ComputerName) Invoke-Command $ComputerName $look | Select-Object PC, DaysOn, FreeGB }`, then `Get-PCHealth $pcs`.',
            sol: PS4_H1 },
          { t: 'code', asScript: true, setup: PS4_IT + '@script health.ps1', show: true, q: 'Stage 2. Include the ones that don’t answer, and say what’s wrong.',
            md: 'Add OFFICE-PC16 to the list, after OFFICE-PC15. Somebody’s let it go to sleep.\n\n- Every name gets a line, in the order given, with a fourth column, `Problem`.\n- `No answer` if the PC didn’t.\n- `Restart it` if it’s been on for more than 14 days.\n- `Nearly full` if it has less than 20 GB free.\n- Nothing, if all’s well. And no red text.', starter: PS4_H1, carry: true,
            must: [[/office-pc16/i, 'Add OFFICE-PC16 to `$pcs`.'], [/erroraction\s+(silentlycontinue|ignore|0)|-ea\s+(silentlycontinue|ignore|0)|2>\s*\$null/i, 'You’re dealing with the PC that doesn’t answer, so keep the red text quiet, with `-ErrorAction SilentlyContinue`.']],
            also: [['. .\\health.ps1 | Out-Null; Get-PCHealth OFFICE-PC16 | Select-Object PC, Problem', '`Get-PCHealth OFFICE-PC16` should say that there’s no answer.']],
            nudge: 'Keep the answers in a variable. Then go through the names, not the answers, and look for each one’s.',
            hint: '`$got = Invoke-Command … -ErrorAction SilentlyContinue`, then `foreach ($name in $ComputerName) { $pc = $got | Where-Object PC -eq $name; $problem = if (-not $pc) { "No answer" } elseif … ; [PSCustomObject]@{ … } }`.',
            sol: PS4_H2 },
          { t: 'code', asScript: true, carry: true, setup: PS4_IT + '@script health.ps1', show: true, say: true, only: true, q: 'Stage 3. Keep the full list, and show only what needs doing.',
            md: '- Save all four to health.csv in `$HOME`.\n- Show how many need a look, like this: `3 of 4 need a look`\n- Under it, a line for each of those: `OFFICE-PC15: Restart it`', starter: PS4_H2,
            must: [[/export-csv|convertto-csv/i, 'Save the list with `Export-Csv $HOME\\health.csv -NoTypeInformation`.']],
            also: [['Import-Csv $HOME\\health.csv | Select-Object PC, FreeGB, Problem', 'health.csv should have all four PCs, with the same columns as before.']],
            nudge: '`Where-Object Problem` keeps the ones where `Problem` isn’t empty. `@( )` round it makes sure you can count them.',
            hint: '`$all = Get-PCHealth $pcs`, `$all | Export-Csv …`, `$bad = @($all | Where-Object Problem)`, `"$($bad.Count) of $($all.Count) need a look"`, then a `foreach`.',
            sol: PS4_H3,
            why: 'With 4 PCs or 400, it’s the same script. Only the list of names is longer, and in most offices the server that looks after the accounts can give you that.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'ps16', title: 'Keys, and nobody watching',
    lessons: [
      {
        id: 'ps16l1', title: 'Keep the key out of the script', blurb: 'Passwords and keys that only you can open, on this PC',
        steps: [
          { t: 'learn', h: 'Who’s asking?', oops: true,
            md: 'Sam’s team has a message board with an address for scripts. Not everyone may read it, so it answers 401 until you show a key.\n\nA key like this is a password for a program. The site gives it to you when you sign up. This board, like the town, only exists in Loop.',
            code: '$board = "https://board.example/api/messages"\nInvoke-RestMethod $board' },
          { t: 'learn', h: 'Show the key',
            md: 'It goes in a header, a note that travels with the request. This site wants the word Bearer and then the key. Others want it a different way, and their instructions say how.\n\nIt works. Now look where the key is.',
            code: '$board = "https://board.example/api/messages"\n$key = "harbour-7431"\n$head = @{ Authorization = "Bearer $key" }\nInvoke-RestMethod $board -Headers $head' },
          { t: 'choice', q: 'A script with its key inside was shared for two minutes, then deleted. What needs doing?',
            opts: ['Cancel that key, and get a new one', 'Nothing, since nobody could have copied it in time', 'Rename the variable, and share the script once more', 'Take the key out of the script, and share it again'], a: 0,
            why: 'Programs watch public sites for keys all day long, and can find one within minutes. Once it’s been out, it’s no longer a secret, whatever you delete.' },
          { t: 'learn', h: 'Lock it in a file', fig: 'ps-key',
            md: '`Get-Credential` asks for a name and a password. A box opens for it on a real PC, and here you type the password on the next line. The key is the password.\n\n`Export-Clixml` saves them. The password is scrambled so that only you can read it, and only on this PC.',
            code: '$cred = Get-Credential board\nharbour-7431\n$cred | Export-Clixml board.xml\nGet-Content board.xml | Select-Object -Last 5' },
          { t: 'learn', h: 'Get it back out',
            md: '`Import-Clixml` reads the file. The password stays hidden until you ask for it with `.GetNetworkCredential().Password`.\n\nDo that at the last moment, and never show the answer. Its length is enough to see that it worked.',
            setup: PS4_KEY, code: '$cred = Import-Clixml board.xml\n$cred\n$key = $cred.GetNetworkCredential().Password\n$key.Length' },
          { t: 'code', asScript: true, setup: PS4_KEY + '\n@script board.ps1', show: true, q: 'Read the board, with no key in the script.',
            md: 'board.xml is beside the script, with the key saved in it. Take the key from there, and show the messages.', starter: '# board.ps1\n$board = "https://board.example/api/messages"\n$head = @{ Authorization = "Bearer harbour-7431" }\nInvoke-RestMethod $board -Headers $head',
            must: [[/import-clixml/i, 'Read the saved key, with `Import-Clixml $PSScriptRoot\\board.xml`.']],
            mustNot: [[/harbour/i, 'The key’s still in the script. Take it from the file instead.']],
            also: [['(Select-String harbour $HOME\\board.ps1 | Measure-Object).Count', 'The key’s still in the script, in a comment. Anyone who gets the file can read that too.'], ['Set-Location C:\\; & $HOME\\board.ps1', 'It works from here. Start the path of board.xml with `$PSScriptRoot`, and it’ll work from anywhere.']],
            nudge: 'Import the file, take the password, then put it in the header.',
            hint: '`$cred = Import-Clixml $PSScriptRoot\\board.xml`, `$key = $cred.GetNetworkCredential().Password`, then `"Bearer $key"`.',
            sol: '# board.ps1\n$board = "https://board.example/api/messages"\n$cred = Import-Clixml $PSScriptRoot\\board.xml\n$key = $cred.GetNetworkCredential().Password\n$head = @{ Authorization = "Bearer $key" }\nInvoke-RestMethod $board -Headers $head' },
          { t: 'learn', h: 'Only you, and only here', oops: true,
            md: 'IT saved this one, on the same PC. Sam can copy the file, and can’t open it.\n\nThat’s the idea: a stolen copy is no use. It also means that a script on another PC, or run by another account, needs a file of its own.',
            setup: '@cred C:\\Users\\Sam\\theirs.xml | board | harbour-7431 | OFFICE-PC14\\ITAdmin', code: 'Import-Clixml theirs.xml' },
          { t: 'learn', h: 'For other PCs, too',
            md: 'A saved sign-in works wherever there’s a `-Credential` setting. This is Sam’s ordinary window, with no rights on RECEPTION-PC. IT has saved its sign-in here, for one task.\n\nThink before you do that. Anything Sam runs can now use it.',
            setup: '@fleet\n@cred C:\\Users\\Sam\\it.xml | OFFICE\\ITAdmin | Quiet-Harbour-27', code: '$it = Import-Clixml it.xml\nInvoke-Command RECEPTION-PC -Credential $it {\n  Get-Service Spooler\n}' },
          { t: 'choice', q: 'Your script keeps a log. Which of these is safe to write in it?',
            opts: ['The name of the file that the key came from', 'The whole header, so that you can check it later', 'The first request each day, exactly as it was sent', 'The key itself, but only when there’s been an error'], a: 0,
            why: 'Logs are read by more people than scripts are, and they get e-mailed when something breaks. Say which key was used, and never what it was.' }
        ]
      },
      {
        id: 'ps16l2', title: 'When nobody’s watching', blurb: 'Say when it’s failed, keep a record, and try again',
        steps: [
          { t: 'learn', h: 'It says it’s fine',
            md: 'This script copies photos from a memory stick, every morning at seven. The stick isn’t in, and nothing was copied.\n\nThe script caught the error and said so, to an empty room. As far as Windows knows it ended well: 0 means no trouble.',
            setup: PS4_TEXT('C:\\Users\\Sam\\copy.ps1', PS4_COPY) + '\n@policy RemoteSigned\n' + PS4_TASK('Photos', 'copy.ps1'), code: '.\\copy.ps1\nStart-ScheduledTask Photos\n$info = Get-ScheduledTaskInfo Photos\n$info.LastTaskResult' },
          { t: 'learn', h: 'Leave with a number',
            md: '`exit 1` ends a script, and tells whoever started it that something went wrong. 0 is for success, and any other number is up to you.\n\nThe task keeps the number as `LastTaskResult`. When you’ve run a script yourself, it’s in `$LASTEXITCODE`.',
            setup: PS4_TEXT('C:\\Users\\Sam\\copy.ps1', PS4_COPY.replace(/\n}$/, '\n  exit 1\n}')) + '\n@policy RemoteSigned\n' + PS4_TASK('Photos', 'copy.ps1'), code: '.\\copy.ps1\n$LASTEXITCODE\nStart-ScheduledTask Photos\n(Get-ScheduledTaskInfo Photos).LastTaskResult' },
          { t: 'learn', h: 'Keep a record',
            md: '`Start-Transcript` copies everything on the screen into a file, until `Stop-Transcript`. `-Append` adds to the end of the last one.\n\nWith a script on a schedule, it’s the only way to see what it would have shown you.',
            setup: '@files', code: 'Start-Transcript log.txt -Append\nGet-ChildItem Documents -File -Name\nStop-Transcript\nGet-Content log.txt | Select-Object -Last 9' },
          { t: 'order', q: 'Put these in order, so that the record always gets finished',
            lines: ['Start-Transcript $PSScriptRoot\\log.txt -Append', 'try {', '  & $PSScriptRoot\\backup.ps1', '} finally {', '  Stop-Transcript', '}'],
            why: '`finally` runs whatever happens, even if the script leaves with `exit`. Without it, an error could skip the last line.' },
          { t: 'code', asScript: true, setup: '@files\n@script weekly.ps1', q: 'Give this script a record, and a number for when it fails.',
            md: 'It copies Sam’s documents to a drive that isn’t there.\n\n- Everything goes in weekly.log, beside the script, and each run adds to it.\n- The record’s finished properly, however it ends.\n- If the copy fails, the script leaves with 1.', starter: '# weekly.ps1\ntry {\n  Copy-Item $HOME\\Documents\\* D:\\Weekly -ErrorAction Stop\n  "Copied"\n} catch {\n  "Not copied: $_"\n}',
            must: [[/start-transcript[^\n]*-append/i, 'Start the record with `Start-Transcript $PSScriptRoot\\weekly.log -Append`.'], [/finally\s*\{[^}]*stop-transcript/i, 'Put `Stop-Transcript` in a `finally` block, so that it runs even after an `exit`.'], [/\bexit\s+1\b/i, 'In `catch`, leave with `exit 1`.']],
            also: [['& $HOME\\weekly.ps1 | Out-Null; $LASTEXITCODE', 'After a copy that failed, `$LASTEXITCODE` should be 1.'], ['Test-Path $HOME\\weekly.log', 'The record should be called weekly.log, in the same folder as the script.']],
            nudge: 'One `try` can have a `catch` and a `finally`. Start the record above it.',
            hint: '`Start-Transcript $PSScriptRoot\\weekly.log -Append` first, `exit 1` at the end of `catch`, then `finally { Stop-Transcript }`.',
            sol: '# weekly.ps1\nStart-Transcript $PSScriptRoot\\weekly.log -Append\ntry {\n  Copy-Item $HOME\\Documents\\* D:\\Weekly -ErrorAction Stop\n  "Copied"\n} catch {\n  "Not copied: $_"\n  exit 1\n} finally {\n  Stop-Transcript\n}' },
          { t: 'learn', h: 'Try again, but not for ever',
            md: 'A busy site is often fine a minute later. Try a few times, wait in between with `Start-Sleep`, then give up. `1..3` is short for 1, 2, 3.\n\nThe town’s site is busy this morning. `break` leaves the loop as soon as it answers.',
            setup: '@web busy 2', code: '$url = "https://api.town.example/weather"\nforeach ($try in 1..3) {\n  try {\n    $w = Invoke-RestMethod $url\n    "Try ${try}: $($w.now) degrees"\n    break\n  } catch {\n    "Try ${try}: no luck"\n    Start-Sleep -Seconds 30\n  }\n}' },
          { t: 'code', asScript: true, setup: '@web busy 2\n@script patient.ps1', show: true, say: true, q: 'Write `Get-Patiently`, which asks an address up to three times.',
            md: '- It hands back the site’s answer as soon as it gets one.\n- It waits 20 seconds after a try that fails.\n- If the third try fails too, it sends the error on, with `throw`.\n\nThe site’s busy at first here.', starter: '# patient.ps1\nfunction Get-Patiently {\n  param($Url)\n\n}\n$w = Get-Patiently "https://api.town.example/weather"\n"High of $($w.high)"',
            must: [[/start-sleep|\bsleep\b/i, 'Wait between tries, with `Start-Sleep -Seconds 20`. A busy site won’t thank you for asking again at once.'], [/\bthrow\b/i, 'After the third try, use `throw` on its own to send the error on.']],
            also: [['. .\\patient.ps1 | Out-Null; (Get-Patiently "https://api.town.example/weather" | Measure-Object).Count', 'When the site answers at once, that should be the end of it. `return` stops it asking again.'], ['@web down\ntry { . .\\patient.ps1 | Out-Null } catch { }; try { Get-Patiently "https://api.town.example/weather" } catch { "Gave up" }', 'When the site’s down for good, it should give up after three tries, and let the error out.']],
            nudge: '`return` hands back the answer and leaves the function, so nothing after it runs. In `catch`, look at which try it was.',
            hint: '`foreach ($try in 1..3) { try { return Invoke-RestMethod $Url } catch { if ($try -eq 3) { throw }; Start-Sleep -Seconds 20 } }`',
            sol: '# patient.ps1\nfunction Get-Patiently {\n  param($Url)\n  foreach ($try in 1..3) {\n    try {\n      return Invoke-RestMethod $Url\n    } catch {\n      if ($try -eq 3) { throw }\n      Start-Sleep -Seconds 20\n    }\n  }\n}\n$w = Get-Patiently "https://api.town.example/weather"\n"High of $($w.high)"' },
          { t: 'learn', h: 'Say what you need', oops: true,
            md: 'A line that starts `#Requires` looks like a comment, and PowerShell obeys it. If the window isn’t right, not one line of the script runs.\n\nThat’s better than getting halfway. `#Requires -Version 5.1` and `#Requires -Modules SamTools` work the same way.',
            setup: PS4_TEXT('C:\\Users\\Sam\\tidy.ps1', '#Requires -RunAsAdministrator\n"Tidying the whole PC"') + '\n@policy RemoteSigned', code: 'Get-Content tidy.ps1\n.\\tidy.ps1' },
          { t: 'learn', h: 'Text that turns into a command',
            md: '`Invoke-Expression`, or `iex`, takes some text and runs it. Here the text was meant to be a file’s name, and there’s more in it than that.\n\nAs a setting of `Get-Item`, the same text could only ever be a name. You’ll hardly ever need `iex`, and never with text from somebody else.',
            setup: '@files', code: '$name = "notes.txt; \'And this ran as well\'"\niex "Get-Item Documents\\$name"' },
          { t: 'choice', q: 'A website says that this line installs a free tool. What does it do?', code: 'irm https://tools.example/get | iex',
            opts: ['It runs whatever the site sends, before you’ve seen it', 'It saves a file, which Windows checks for viruses first', 'It runs a script, but only if the site has signed it', 'It shows you the script, then asks if you want to go on'], a: 0,
            why: 'Some honest tools do install this way. It’s also how people are tricked into attacking their own PCs. Run the first half alone, and read what comes back.' }
        ]
      },
      {
        id: 'ps16l3', title: 'Build: the report that sends itself', blurb: 'A message on the team’s board every morning, with nobody at the desk', build: true,
        steps: [
          { t: 'learn', h: 'Something to send, and somewhere to send it',
            md: 'You’ll write post.ps1. Each morning it tells the team’s board how much space this PC has left.\n\nBy the end it copes with a busy site, keeps a record, and puts itself on the schedule. The key is already saved, in board.xml.',
            setup: PS4_KEY, code: '$cred = Import-Clixml board.xml\n$cred.UserName\n$board = "https://board.example/api/messages"\n$board' },
          { t: 'code', asScript: true, setup: PS4_KEY + '\n@script post.ps1', q: 'Stage 1. Put the message on the board.',
            md: '`$text` is ready. The board wants a `Post`, with the key in its header, and JSON with one part, called `text`.\n\n- Take the key from board.xml, beside the script.\n- The address is `https://board.example/api/messages`\n- Send it once, and show nothing.', starter: PS4_P0,
            must: [[/import-clixml[^\n]*psscriptroot|psscriptroot[^\n]*board\.xml/i, 'Read the key from `$PSScriptRoot\\board.xml`. A task won’t start in this folder.'], [/convertto-json/i, 'The board wants JSON: `@{ text = $text } | ConvertTo-Json`.']],
            mustNot: [[/harbour/i, 'Keep the key out of the script. It’s in board.xml.']],
            also: [['(Select-String harbour $HOME\\post.ps1 | Measure-Object).Count', 'The key’s in the script, in a comment. Anyone who gets the file can read that too.'], ['(& $HOME\\post.ps1 | Measure-Object).Count', 'It works. Send the board’s answer to `Out-Null`, so that nothing’s shown.']],
            nudge: 'Get the key, make a hash table of everything `Invoke-RestMethod` needs, then splat it.',
            hint: '`$send = @{ Uri = …; Method = "Post"; Headers = @{ Authorization = "Bearer $key" }; Body = @{ text = $text } | ConvertTo-Json; ContentType = "application/json" }`, then `Invoke-RestMethod @send | Out-Null`.',
            sol: PS4_P1 },
          { t: 'code', asScript: true, carry: true, setup: PS4_KEY + '\n@web busy 2\n@script post.ps1', show: true, say: true, only: true, q: 'Stage 2. Try three times, and say how it went.',
            md: 'The board’s busy this morning. Try up to three times, with a minute between them.\n\n- After a try that fails, show `Try 1 failed`, with its number.\n- When it works, show `Sent on try 3`, and stop.\n- If the third fails too, leave with 1.', starter: PS4_P1,
            must: [[/start-sleep|\bsleep\b/i, 'Wait a minute between tries, with `Start-Sleep -Seconds 60`.'], [/\bexit\s+1\b/i, 'When the last try fails, leave with `exit 1`, so that the task knows.']],
            also: [['& $HOME\\post.ps1', 'On a day when the board isn’t busy, it should send it once, and stop. `break` leaves the loop.'], ['@web down\n& $HOME\\post.ps1; $LASTEXITCODE', 'When the board’s down for good, there should be three tries, and then the script should leave with 1.']],
            nudge: 'Only the line that sends it goes in the loop. Everything above stays as it is.',
            hint: '`foreach ($try in 1..3) { try { Invoke-RestMethod @send | Out-Null; "Sent on try $try"; break } catch { "Try $try failed"; if ($try -eq 3) { exit 1 }; Start-Sleep -Seconds 60 } }`',
            sol: PS4_P2 },
          { t: 'code', asScript: true, carry: true, setup: PS4_KEY + '\n@policy RemoteSigned\n@script post.ps1 -Install', q: 'Stage 3. Keep a record, and run every morning.',
            md: '- With `-Install`, it registers a task called Morning report, which runs this script every day at 08:45, and then stops.\n- Without it, everything’s kept in post.log, beside the script. Each run adds to it, and it’s finished properly even after an `exit`.\n\nLoop runs it with `-Install` here.', starter: PS4_P2,
            must: [[/param\s*\(\s*\[switch\]\s*\$install/i, 'Start with `param([switch]$Install)`, above everything but comments.'], [/start-transcript[^\n]*-append/i, 'Keep the record with `Start-Transcript $PSScriptRoot\\post.log -Append`.'], [/finally\s*\{[^}]*stop-transcript/i, 'Put `Stop-Transcript` in a `finally` block, so that it runs even after an `exit`.']],
            also: [['(Get-ScheduledTask "Morning report").Actions | Select-Object Execute, Arguments', 'The task should run powershell.exe, with `-NoProfile -File` and then `$PSCommandPath`.'], ['Start-ScheduledTask "Morning report"; (Get-ScheduledTaskInfo "Morning report").LastTaskResult; Test-Path $HOME\\post.log', 'The task is there. When it runs, it should send the message, end with 0, and leave a record in post.log.'], ['@web down\nStart-ScheduledTask "Morning report"; (Get-ScheduledTaskInfo "Morning report").LastTaskResult', 'On a morning when the board’s down, the task’s result should be 1.']],
            nudge: 'The part for `-Install` is the same as the evening backup’s. After it, start the record, and put all the rest in `try`, with `Stop-Transcript` in `finally`.',
            hint: '`if ($Install) { Register-ScheduledTask "Morning report" -Action $do -Trigger $when; return }`, then `Start-Transcript $PSScriptRoot\\post.log -Append`, then `try { … } finally { Stop-Transcript }`.',
            sol: PS4_P3,
            why: 'That completes Level 4. This one script asks Windows a question, signs in without giving its key away, puts up with a busy site, and leaves a record for the day it goes wrong. Swap the board for whatever your own team uses, and it’s a real tool.' }
        ]
      }
    ]
  }
);
