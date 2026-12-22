/* PowerShell, Level 1: PowerShell as a language, from nothing. (IT support meets it in its Level 2 as a tool for looking after PCs; this
   course is for anyone who wants a Windows PC to do the boring jobs.) The learner types on the same practice PC, OFFICE-PC14, through
   language `ps` (see the PowerShell course's section in sim-win.js): cmdlets and help, files, objects and the pipeline, variables, text,
   numbers and lists, then decisions, loops and scripts. It is Windows PowerShell 5.1, the one that comes with Windows 11.
   @files fills Sam's Downloads with eleven files to sort out, @text puts a file with words in it somewhere, and @script name.ps1 makes
   the task a script: it is written in the editor (asScript), saved under that name where the learner is, and Run runs it.
   Tasks are judged on where the PC ends up and, with show, on what was shown; `say` lets text that a command writes count as shown.
   Lesson ids: ps1l1 and on. */
var PS_DL = '@files\n@cd C:\\Users\\Sam\\Downloads';
var PS_TIDY = PS_DL + '\n@script tidy.ps1';
var PS_HELLO = '@text hello.ps1 | "Good morning, Sam"\\nGet-Date -Format dddd';
var PS_B1 = 'Set-Location Downloads\nGet-ChildItem | Sort-Object Length -Descending';
var PS_B2 = PS_B1 + '\n$big = Get-ChildItem |\n  Where-Object { $_.Length -gt 50MB }\n$big | Select-Object Name, Length';
var PS_N1 = '$today = Get-Date -Format yyyy-MM-dd\n$path = "Documents\\$today.txt"\n$path';
var PS_N2 = PS_N1 + '\nSet-Content $path "Notes for $today"\n$files = Get-ChildItem Downloads\nAdd-Content $path "Downloads: $($files.Count) files"';
var PS_T1 = 'if (-not (Test-Path Pictures)) {\n  New-Item -ItemType Directory Pictures\n}';
var PS_T2 = PS_T1 + '\n$photos = Get-ChildItem *.jpg\nforeach ($p in $photos) {\n  Move-Item $p.FullName Pictures -WhatIf\n}';
var COURSE_PS = {
  id: 'ps', lang: 'ps', name: 'PowerShell', file: 'ps1', main: 'PowerShell',
  says: 'Make a Windows PC do the boring jobs',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'ps1', title: 'Commands that say what they do',
      lessons: [
        {
          id: 'ps1l1', title: 'Your first cmdlets', blurb: 'A verb, a dash and a noun',
          steps: [
            { t: 'learn', h: 'A PC that does the boring jobs',
              md: 'Renaming two hundred photos. Finding what’s filling the drive. Writing the same report every morning. PowerShell does jobs like these while you do something else.\n\nIt’s two things in one: a window where you type commands, and a language for writing scripts. It comes with every Windows 11 PC.\n\nHere you’ll use a practice PC. It’s called OFFICE-PC14, Sam works on it, and nothing you do to it touches your own computer.' },
            { t: 'learn', h: 'Verb, dash, noun',
              md: 'A PowerShell command is called a cmdlet, said “command-let”. Its name is a verb, a dash and a noun: what to do, and what to do it to.\n\n`Get-Date` gets the date. The practice PC’s clock stands still, so it’s always the same Wednesday morning here.',
              code: 'Get-Date' },
            { t: 'type', q: 'Type the cmdlet that gets the date and time.', answers: ['Get-Date'],
              why: '`Get` is the verb, `Date` the noun. Once you know a few verbs, you can often guess a cmdlet’s name.' },
            { t: 'learn', h: 'Same verb, new noun',
              md: '`Get` is the verb you’ll use most. It only ever looks, so it’s safe to try.\n\n`Get-Location` says which folder you’re in. A folder is a place for files, and every person who uses the PC has one of their own: this is Sam’s.',
              code: 'Get-Location' },
            { t: 'choice', q: 'A service is a program that Windows runs in the background. Which of these would list them?',
              opts: ['`Get-Service`', '`Service-Get`', '`Get Service`', '`List_Service`'], a: 0, mono: true,
              why: 'The verb comes first, then a dash, then the noun. The noun is always singular, even when there are many to get.' },
            { t: 'learn', h: 'The prompt',
              md: 'PowerShell shows a prompt when it’s ready for you: `PS`, the folder you’re in, then `>`. You type after that.\n\nCapitals make no difference to a cmdlet’s name. People write `Get-Date` because it’s easier to read, and `get-date` works just as well.',
              code: 'get-date\nGET-LOCATION' },
            { t: 'learn', h: 'When it says no', oops: true,
              md: 'A misspelt cmdlet gets a lot of red text on a real PC. Only the first line matters at first: the term `is not recognized`, spelt the American way, which means PowerShell knows no command by that name.\n\nNothing has gone wrong with the PC. Check the spelling and type it again.',
              code: 'Get-Dat' },
            { t: 'learn', h: 'Saying how: a parameter',
              md: 'A parameter is a setting for a cmdlet. Its name starts with a dash, and its value comes after it.\n\n`-Format` says how to write the date: `yyyy` is the year, `MM` the month and `dd` the day. Capitals do matter in this one place, because `mm` means minutes.',
              code: 'Get-Date -Format yyyy-MM-dd' },
            { t: 'blank', q: 'Show only the name of the day, such as Wednesday', code: 'Get-Date ___ dddd', gaps: ['-Format'],
              opts: ['-Format', 'Format', '/Format', '=Format'],
              why: 'A parameter’s name always starts with a dash. Four letter d’s ask for the day’s whole name.' },
            { t: 'code', q: 'Show which folder you’re in. Then show today’s date with the day first, in the form 09-12-2026.', starter: ``, show: 'all',
              hint: '`Get-Location`, then `Get-Date -Format dd-MM-yyyy`.',
              sol: 'Get-Location\nGet-Date -Format dd-MM-yyyy' }
          ]
        },
        {
          id: 'ps1l2', title: 'Finding your own way', blurb: 'Get-Command, Get-Help, and a key called Tab',
          steps: [
            { t: 'learn', h: 'Nobody remembers them all',
              md: 'Windows has well over a thousand PowerShell commands, and people who’ve used it for years still look them up. Two cmdlets do the looking.\n\n`Get-Command` finds commands by name. The `*` stands for any letters at all, so `*date*` means anything with date in it, even inside a word like Update. The practice PC has fewer to find than a real one.',
              code: 'Get-Command *date*' },
            { t: 'choice', q: 'You want to rename a file, and don’t know which cmdlet does it. What’s a good first try?',
              opts: ['`Get-Command *rename*`', '`Get-Date *rename*`', '`Rename-Command file`', '`Get-Location rename`'], a: 0, mono: true,
              why: '`Get-Command` with stars finds every command that has the word in its name. Here it would find `Rename-Item`.' },
            { t: 'learn', h: 'What does this one do?',
              md: '`Get-Help` and a cmdlet’s name shows what it’s for, then how it’s typed.\n\nIn that second part, square brackets mean you can leave something out. The words in pointed brackets are the kind of value to give: `<String>` is a piece of text.',
              code: 'Get-Help Get-ChildItem' },
            { t: 'learn', h: 'Skip to the examples',
              md: 'The quickest way to learn a cmdlet is to see it used. `-Examples` shows just that.\n\nHelp on the practice PC is shorter than the real thing. On a new PC, the examples have to be downloaded once, with `Update-Help`, by someone with an administrator’s account.',
              code: 'Get-Help Get-Date -Examples' },
            { t: 'blank', q: 'Show ways of using the cmdlet that makes a random number', code: '___ Get-Random ___', gaps: ['Get-Help', '-Examples'],
              opts: ['Get-Help', '-Examples', 'Get-Command', '-Format', 'Show-Me'],
              why: '`Get-Help` explains a cmdlet, and `-Examples` goes straight to the useful part.' },
            { t: 'learn', h: 'Let it finish the word',
              md: 'Cmdlets have long names so that they can be read. Nobody types all of one.\n\nOn a real PC, type `Get-Ch` and press the Tab key, and PowerShell finishes it. Tab does parameters and file names too. In Loop, tap one of the words above the keys.\n\nThe up arrow brings back the last line you typed.' },
            { t: 'learn', h: 'Short names',
              md: 'Some cmdlets have an alias, a second and shorter name. `ls`, which lists files on Linux and a Mac, works here because it’s an alias for `Get-ChildItem`.\n\nAliases are handy at the keyboard. In anything you’ll keep, write the full name, so the next person can read it.',
              code: 'Get-Alias ls\nGet-Alias -Definition Get-ChildItem' },
            { t: 'choice', q: 'You’re writing a script that other people will look after. Which line is the best one to put in it?',
              opts: ['`Get-ChildItem Documents`', '`gci Documents`', '`ls Documents`', '`dir Documents`'], a: 0, mono: true,
              why: 'All four do the same. The full name is the only one that says what it does to someone who’s never seen it.' },
            { t: 'code', q: '`Get-ChildItem Documents` lists everything in Sam’s Documents. One parameter makes it list only the folders. Find it with `Get-Help`, then use it.', starter: ``, show: true,
              must: [[/-d\w*\b|psiscontainer|\bmode\b/i, 'That lists the files as well. Look in the help for the parameter that asks for folders only.']],
              nudge: 'Try the examples in the help for Get-ChildItem.',
              hint: 'The word is Directory, another name for a folder: `Get-ChildItem Documents -Directory`.',
              sol: 'Get-Help Get-ChildItem -Examples\nGet-ChildItem Documents -Directory',
              why: 'You didn’t need to be told the parameter. Looking it up is how most PowerShell gets written.' }
          ]
        },
        {
          id: 'ps1l3', title: 'Files and folders', blurb: 'Make, read, move and delete, with a rehearsal first',
          steps: [
            { t: 'learn', h: 'What’s in here?',
              md: '`Get-ChildItem` lists what’s inside a folder. With no name after it, it lists the folder you’re in.\n\nA `d` at the start of `Mode` marks a folder, short for directory. `Length` is a file’s size in bytes; a byte is about one letter of text.',
              code: 'Get-ChildItem Documents' },
            { t: 'learn', h: 'Moving about',
              md: '`Set-Location` goes into another folder, and `cd` is its alias. Two dots, `..`, mean the folder above.\n\nWatch the prompt: it changes to show where you are.',
              code: 'Set-Location Documents\nSet-Location Invoices\nSet-Location ..' },
            { t: 'type', q: 'You’re in `C:\\Users\\Sam`. Type the command that goes into the Downloads folder.', answers: ['Set-Location Downloads', 'cd Downloads', 'Set-Location .\\Downloads', 'cd .\\Downloads', 'sl Downloads', 'Set-Location -Path Downloads'],
              why: 'A name on its own means a folder inside this one.' },
            { t: 'learn', h: 'Making things',
              md: '`New-Item` makes a file, unless you ask for something else. `-ItemType Directory` asks for a folder.\n\nIt shows what it made, which is how you know it worked.',
              code: 'New-Item -ItemType Directory Club' },
            { t: 'learn', h: 'Writing, adding, reading',
              md: '`Set-Content` puts text in a file, making the file if it isn’t there. `Add-Content` adds a line to the end. `Get-Content` reads it back.\n\nText goes in quotes. Only `Get-Content` shows anything here: in PowerShell, silence usually means it worked.',
              code: 'Set-Content list.txt "Milk"\nAdd-Content list.txt "Bread"\nGet-Content list.txt' },
            { t: 'choice', q: 'list.txt has twenty lines in it. What does `Set-Content list.txt "Eggs"` leave in the file?',
              opts: ['One line, Eggs', 'Twenty-one lines, with Eggs last', 'Twenty-one lines, with Eggs first', 'The same twenty lines, and an error'], a: 0,
              why: '`Set-Content` replaces what was there, without asking. `Add-Content` is the one that keeps it.' },
            { t: 'learn', h: 'Copy, move, rename',
              md: '`Copy-Item`, `Move-Item` and `Rename-Item` do what they say. The first two take what, then where to.\n\nIf the place is a folder, the file goes inside it and keeps its name. If nothing there has that name, PowerShell takes it as a new name for the file, so a misspelt folder renames your file.',
              code: 'Copy-Item Documents\\notes.txt Desktop\nRename-Item Desktop\\notes.txt numbers.txt\nGet-ChildItem Desktop' },
            { t: 'learn', h: 'A rehearsal: -WhatIf',
              md: '`Remove-Item` deletes, and there’s no Recycle Bin to get things back from. So rehearse it first. With `-WhatIf` on the end, PowerShell says what it would do, and does nothing.\n\n`*.jpg` means every file whose name ends in .jpg.',
              setup: '@files', code: 'Remove-Item Downloads\\*.jpg -WhatIf' },
            { t: 'choice', q: 'The rehearsal lists three holiday photos, and a fourth file you wanted to keep. What now?',
              opts: ['Change the pattern, and rehearse it again', 'Run it without `-WhatIf`, then undo the fourth', 'Run it, and take the file out of the Recycle Bin', 'Restart the PC, so that nothing is deleted'], a: 0,
              why: 'Nothing has happened yet, and that’s the point of a rehearsal. Once it’s run for real, there’s no undo.' },
            { t: 'code', q: 'In Sam’s Documents folder, make a folder called Old, and move notes.txt into it.', starter: ``,
              nudge: 'Go into Documents first, and both steps are shorter.',
              hint: '`Set-Location Documents`, `New-Item -ItemType Directory Old`, then `Move-Item notes.txt Old`.',
              sol: 'Set-Location Documents\nNew-Item -ItemType Directory Old\nMove-Item notes.txt Old' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'ps2', title: 'Objects, not text',
      lessons: [
        {
          id: 'ps2l1', title: 'What an object is', blurb: 'Facts with names, and how to ask for one',
          steps: [
            { t: 'learn', h: 'More than words on a screen', fig: 'ps-object',
              md: 'Most command lines answer in plain text. PowerShell answers with objects.\n\nAn object is a thing with facts about it, each with its own name. The facts are called properties. A file has a `Name`, a `Length`, a `LastWriteTime` and more.\n\nThe table you see is only a way of showing a few of them.',
              code: 'Get-Item Documents\\notes.txt' },
            { t: 'learn', h: 'The dot asks for one',
              md: 'A dot and a property’s name gets that fact on its own.\n\nThe brackets round the first part mean “do this first”. PowerShell gets the file, and then the dot asks it something.',
              code: '(Get-Item Documents\\notes.txt).Length\n(Get-Item Documents\\notes.txt).LastWriteTime' },
            { t: 'blank', q: 'Which year is it?', code: '(___).___', gaps: ['Get-Date', 'Year'],
              opts: ['Get-Date', 'Year', 'Get-Year', 'Date'],
              why: 'A date is an object too. `Year`, `Month`, `Day` and `DayOfWeek` are some of its properties.' },
            { t: 'learn', h: 'What else does it have?',
              md: '`Get-Member` lists everything an object can tell you or do. The `|` sends the file to it: you’ll meet that properly in the next lesson.\n\nAnything whose type ends in `Property` is a fact. Each `Method` is something the object can do.',
              code: 'Get-Item Documents\\notes.txt | Get-Member' },
            { t: 'choice', q: 'You’re writing a script about files, and wonder if a file knows when it was created. What’s the quickest way to find out?',
              opts: ['Send a file to `Get-Member`, and read the list', 'Try every word you can think of after a dot', 'Open the file, and look for a date inside it', 'Make a new file, and time how long it takes'], a: 0,
              why: '`Get-Member` shows every property by name, and `CreationTime` is there.' },
            { t: 'learn', h: 'Choosing the facts to show',
              md: '`Select-Object` picks the properties you name, for every object that reaches it. You can ask for ones the usual table leaves out, such as `Extension`, the ending of a file’s name.\n\nA line that ends in `|` isn’t finished, so you can carry on underneath.',
              code: 'Get-ChildItem Documents |\n  Select-Object Name, Extension' },
            { t: 'learn', h: 'Asking it to do something',
              md: 'A method is used with a dot as well, and always has brackets after its name. What goes inside the brackets is what the method needs to know.\n\n`AddDays(7)` works out the date a week from now. The date you started from doesn’t change.',
              code: '(Get-Date).AddDays(7)' },
            { t: 'choice', q: 'Which of these is a method, and not a property?',
              opts: ['`AddDays(30)`', '`DayOfWeek`', '`Length`', '`Extension`'], a: 0, mono: true,
              why: 'The brackets give it away. A property is a fact you read. A method does something.' },
            { t: 'code', q: 'When was report.docx, in Sam’s Documents, last written to? Show that date and time on its own, with no table.', starter: ``, show: true,
              nudge: 'Get the file inside brackets, then use a dot.',
              hint: '`(Get-Item Documents\\report.docx).LastWriteTime`',
              sol: '(Get-Item Documents\\report.docx).LastWriteTime' },
            { t: 'code', q: 'Show a table of everything in Downloads with just two columns: `Name`, then `LastWriteTime`.', starter: ``, setup: '@files', show: true,
              hint: '`Get-ChildItem Downloads | Select-Object Name, LastWriteTime`',
              sol: 'Get-ChildItem Downloads |\n  Select-Object Name, LastWriteTime' }
          ]
        },
        {
          id: 'ps2l2', title: 'The pipeline', blurb: 'Filter, sort, take a few, and add up',
          steps: [
            { t: 'learn', h: 'One hands on to the next', fig: 'ps-pipe',
              md: 'The `|` is called a pipe. It sends what one cmdlet gets straight into the next, object by object.\n\nHere `Get-ChildItem` gets the files, and `Sort-Object` puts them in order of `Length`, smallest first.',
              setup: '@files', code: 'Get-ChildItem Downloads |\n  Sort-Object Length' },
            { t: 'learn', h: 'Keeping some',
              md: '`Where-Object` asks a question about each object, and keeps the ones where the answer is yes. The question goes in curly brackets.\n\n`$_` means “the one being looked at”. `-gt` means greater than, and PowerShell knows what `100MB` is.',
              setup: '@files', code: 'Get-ChildItem Downloads |\n  Where-Object { $_.Length -gt 100MB }' },
            { t: 'learn', h: 'Comparing, in letters',
              md: 'PowerShell compares with short words:\n\n- `-eq` equal, and `-ne` not equal\n- `-gt` greater than, and `-lt` less than\n- `-ge` greater or equal, and `-le` less or equal\n\nThe usual sign, `>`, already has a job: it sends what a command shows into a file.',
              setup: '@files', code: 'Get-ChildItem Downloads |\n  Where-Object { $_.Extension -eq ".pdf" }' },
            { t: 'blank', q: 'Keep the files smaller than a megabyte', code: 'Get-ChildItem Downloads |\n  Where-Object { ___.Length ___ 1MB }', gaps: ['$_', '-lt'],
              opts: ['$_', '-lt', '-gt', '<', '$this'],
              why: '`$_` is each file in turn, and `-lt` is less than.' },
            { t: 'learn', h: 'Sort, then take',
              md: '`-Descending` turns the order round, so the biggest or newest comes first. Then `Select-Object -First 3` takes three and stops.\n\nTogether they answer “which are the biggest three?”',
              setup: '@files', code: 'Get-ChildItem Downloads |\n  Sort-Object Length -Descending |\n  Select-Object Name, Length -First 3' },
            { t: 'choice', q: 'Someone puts `Select-Object -First 3` before the sort instead of after it. What do they get?',
              opts: ['The first three in name order, sorted by size', 'The three biggest files, just the same', 'An error, because sorting has to come first', 'Every file, with the first three at the top'], a: 0,
              why: 'Each cmdlet only sees what the one before hands on. By the time the sort runs, only three files are left.' },
            { t: 'order', q: 'Put these in order to show the names of the two newest files',
              lines: ['Get-ChildItem Downloads |', '  Sort-Object LastWriteTime -Descending |', '  Select-Object Name -First 2'],
              why: 'Get everything, put the newest first, then take two.' },
            { t: 'learn', h: 'Counting and adding up',
              md: '`Measure-Object` counts what reaches it. Give it a property and `-Sum`, and it adds that up as well.\n\nThe answer is an object, so a dot gets one part of it.',
              setup: '@files', code: 'Get-ChildItem Downloads |\n  Measure-Object Length -Sum' },
            { t: 'code', q: 'Show the photos in Downloads, the files whose `Extension` is `.jpg`, with the biggest first.', starter: ``, setup: '@files', show: true,
              nudge: 'Three steps, joined by pipes: get, keep, sort.',
              hint: '`Get-ChildItem Downloads | Where-Object { $_.Extension -eq ".jpg" } | Sort-Object Length -Descending`',
              sol: 'Get-ChildItem Downloads |\n  Where-Object { $_.Extension -eq ".jpg" } |\n  Sort-Object Length -Descending' }
          ]
        },
        {
          id: 'ps2l3', title: 'Build: what’s filling the drive?', blurb: 'Three stages: look, narrow it down, write it up', build: true,
          steps: [
            { t: 'learn', h: 'Almost full',
              md: 'Windows says drive C: is nearly full. Sam thinks something in Downloads is to blame, but there’s a lot in there.\n\nFind out what it is, and leave Sam a list. Nothing gets deleted: that’s Sam’s choice.\n\nThis build has three stages, and your commands carry over from each stage to the next.' },
            { t: 'code', setup: '@files', show: true, q: 'Stage 1. Go into Downloads, and list what’s there with the biggest first.', starter: ``,
              nudge: 'Two commands. The second one has a pipe in it.',
              hint: '`Set-Location Downloads`, then `Get-ChildItem | Sort-Object Length -Descending`.',
              sol: PS_B1 },
            { t: 'code', setup: '@files', carry: true, show: true, q: 'Stage 2. Most of these are small. Show only the files over 50MB, in a table with `Name` and `Length`.',
              md: 'You’ll need the same files again in Stage 3, so keep them under a name first: start the line with `$big =`, and they stay in `$big`. The next unit has more on this.',
              starter: PS_B1 + '\n',
              nudge: '`$big = Get-ChildItem | Where-Object { ... }` keeps the files. Then send `$big` to Select-Object.',
              hint: '`$big = Get-ChildItem | Where-Object { $_.Length -gt 50MB }`, then `$big | Select-Object Name, Length`.',
              sol: PS_B2 },
            { t: 'code', setup: '@files', carry: true, show: true, q: 'Stage 3. Write it up: save the table in big-files.txt, then show how much those files add up to.',
              md: 'Put `>` and the file’s name on the end of a line, and what it would have shown goes into the file instead. Save the table here in Downloads.\n\nThen use `Measure-Object` for the total.',
              starter: PS_B2 + '\n',
              nudge: '`$big | Select-Object Name, Length > big-files.txt` writes the file. Then measure the `Length` of `$big`.',
              hint: '`$big | Select-Object Name, Length > big-files.txt`, then `$big | Measure-Object Length -Sum`.',
              sol: PS_B2 + '\n$big | Select-Object Name, Length > big-files.txt\n$big | Measure-Object Length -Sum',
              why: 'Three files hold almost 8 billion bytes, about 7.3 GB, and the biggest hasn’t been touched since March. Sam can decide in a minute, from a list that took you four lines.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'ps3', title: 'Values and variables',
      lessons: [
        {
          id: 'ps3l1', title: 'Variables and text', blurb: 'A name for a value, and text with gaps in it',
          steps: [
            { t: 'learn', h: 'A name for a value',
              md: 'A variable is a name with a value kept under it. In PowerShell the name starts with `$`, and `=` puts the value in.\n\nPutting a value in shows nothing. Type the variable on its own to see what’s there.',
              code: '$name = "Sam"\n$name' },
            { t: 'learn', h: 'Text that fills itself in',
              md: 'Text in double quotes is looked through for variables, and each one is swapped for its value. Text in single quotes is left exactly as you typed it.',
              code: '$name = "Sam"\n"Good morning, $name"\n\'Good morning, $name\'' },
            { t: 'choice', q: '`$n` holds 5. What does `\'I have $n\'` show?',
              opts: ['I have $n', 'I have 5', 'I have', 'An error'], a: 0,
              why: 'Single quotes leave everything alone, even a dollar sign. Double quotes would have shown 5.' },
            { t: 'learn', h: 'A dot inside quotes', oops: true,
              md: 'Inside quotes, PowerShell fills in `$file` and stops. The dot and what follows it are taken as ordinary text, so you get the file’s whole path with `.Length` stuck on the end.\n\nIt’s one of the commonest slips there is.',
              code: '$file = Get-Item Documents\\notes.txt\n"Size: $file.Length"' },
            { t: 'learn', h: 'Work it out first: $( )',
              md: 'Put `$( )` round anything that needs working out. PowerShell does that part first, and puts the answer in the text.\n\nAnything can go inside: a property, a sum, or a whole command.',
              code: '$file = Get-Item Documents\\notes.txt\n"Size: $($file.Length) bytes"\n"Next year is $((Get-Date).Year + 1)"' },
            { t: 'blank', q: 'Show the name of the day in a sentence', code: '$d = Get-Date\n"It is ___ today"', gaps: ['$($d.DayOfWeek)'],
              opts: ['$($d.DayOfWeek)', '$d.DayOfWeek', '($d.DayOfWeek)', '$d(DayOfWeek)'],
              why: 'A property inside quotes needs `$( )` round it.' },
            { t: 'learn', h: 'Text can do things too',
              md: 'A piece of text is an object, with a `Length` and plenty of methods. `ToUpper()` gives it in capitals, and `Replace` swaps one piece for another.\n\nEach gives you new text. The variable still holds what it did.',
              code: '$file = "summer trip.jpg"\n$file.ToUpper()\n$file.Replace(" ", "-")\n$file' },
            { t: 'spot', q: 'This should say “Backed up report.docx”. Which line is wrong?', code: '$file = "report.docx"\n$done = \'Backed up $file\'\n$done', a: 2,
              why: 'Line 2 uses single quotes, so `$file` stays as it is. Double quotes would fill it in.' },
            { t: 'code', q: 'Put Leeds in a variable called `$place`. Then use `$place` inside a piece of text to show: Meet me in Leeds', starter: ``, show: true, say: true,
              must: [[/\$place\s*=/i, 'Put Leeds in a variable called `$place` first, with `=`.'], [/"[^"\n]*\$place|\+\s*\$place|\$\(\s*\$place/i, 'It says the right thing, but it doesn’t use `$place`. Put `$place` inside the double quotes, and PowerShell fills it in.']],
              hint: '`$place = "Leeds"`, then `"Meet me in $place"`.',
              sol: '$place = "Leeds"\n"Meet me in $place"' },
            { t: 'fix', q: 'This should show how big Sam’s budget is, in a sentence. It shows the file’s whole path instead. Mend it.', show: true, say: true,
              starter: '$file = Get-Item Documents\\budget.xlsx\n"The budget is $file.Length bytes"',
              hint: 'Put `$( )` round `$file.Length`.',
              sol: '$file = Get-Item Documents\\budget.xlsx\n"The budget is $($file.Length) bytes"' }
          ]
        },
        {
          id: 'ps3l2', title: 'Numbers, lists and pairs', blurb: 'Sums, arrays and hash tables',
          steps: [
            { t: 'learn', h: 'A calculator, too',
              md: 'Type a sum, and PowerShell answers it. `*` multiplies and `/` divides. `%` gives what’s left over.\n\nIt knows sizes as well: `KB`, `MB` and `GB` can go straight after a number.',
              code: '7 * 6\n10 / 4\n10 % 4\n2GB / 1MB' },
            { t: 'learn', h: 'Is it a number, or text?',
              md: 'Anything in quotes is text, even if it looks like a number. With `+`, the thing on the left decides what happens.\n\nText on the left joins. A number on the left adds.\n\n`[int]` in front turns text into a whole number first.',
              code: '"5" + 3\n5 + "3"\n[int]"5" + 3' },
            { t: 'choice', q: 'What does `"10" + 5` show?', opts: ['105', '15', '10 5', 'An error'], a: 0,
              why: 'The left side is text, so the 5 is joined on the end.' },
            { t: 'learn', h: 'Fewer decimal places',
              md: '`[math]::Round` rounds a number. The first value is the number, and the second is how many decimal places to keep.\n\nThis turns bytes into something a person can read.',
              code: '$bytes = 1468006400\n$bytes / 1GB\n[math]::Round($bytes / 1GB, 1)' },
            { t: 'learn', h: 'A list in one variable',
              md: 'Put commas between values, and one variable holds them all. This is called an array.\n\nEach value has a number, counting from 0. A number in square brackets picks one out, and -1 is the last.',
              code: '$team = "Jo", "Alex", "Priya"\n$team[0]\n$team[-1]\n$team.Count' },
            { t: 'blank', q: 'Show the second day', code: '$days = "Mon", "Tue", "Wed"\n$days[___]', gaps: ['1'],
              opts: ['1', '2', '0', '-1'],
              why: 'Counting starts at 0, so the second value is number 1.' },
            { t: 'learn', h: 'One more on the end',
              md: '`+=` adds to what’s there. With a list, that puts a new value on the end. With a number, it adds it on.\n\nTo put a list into a sentence, `-join` sticks the values together with whatever you choose between them.',
              code: '$team = "Jo", "Alex"\n$team += "Priya"\n$team -join ", "' },
            { t: 'learn', h: 'Pairs: look it up by name',
              md: 'A hash table keeps pairs: a name, called a key, and its value. It’s the thing for looking something up.\n\nIt’s written `@{ }`, with `=` in each pair and `;` between them. `[ordered]` keeps them in the order you wrote them.',
              code: '$phone = [ordered]@{ Jo = 2015; Alex = 2032 }\n$phone["Alex"]\n$phone' },
            { t: 'choice', q: 'You need the price of any drink on a menu, given its name. What should hold the menu?',
              opts: ['A hash table, with drinks as keys', 'An array of the prices, cheapest first', 'One piece of text with the menu in it', 'A variable for each drink on the menu'], a: 0,
              why: '`$menu["Tea"]` answers at once. In an array, you’d have to know which number tea is.' },
            { t: 'code', q: 'Make a list called `$snacks` holding Tea, Cake and Fruit. Show how many there are, then show the last one.', starter: ``, show: 'all', say: true,
              must: [[/\$snacks\s*=/i, 'Make the list first: `$snacks =`, then the three values with commas between them.'], [/\$snacks(\.|\[|\s*\|)/i, 'Use `$snacks` to find the answers, so it still works when the list changes.']],
              hint: '`$snacks = "Tea", "Cake", "Fruit"`, then `$snacks.Count`, then `$snacks[-1]`.',
              sol: '$snacks = "Tea", "Cake", "Fruit"\n$snacks.Count\n$snacks[-1]' },
            { t: 'code', q: 'How big is Windows11.iso, in Downloads? Show its size in GB, rounded to one decimal place.', starter: ``, setup: '@files', show: true, say: true,
              must: [[/\.iso[\s\S]*\.length|\.length[\s\S]*\.iso/i, 'Get the size from the file itself, with `.Length`.']],
              nudge: 'Get the file into a variable, divide its Length by 1GB, then round.',
              hint: '`$iso = Get-Item Downloads\\Windows11.iso`, then `[math]::Round($iso.Length / 1GB, 1)`.',
              sol: '$iso = Get-Item Downloads\\Windows11.iso\n[math]::Round($iso.Length / 1GB, 1)' }
          ]
        },
        {
          id: 'ps3l3', title: 'Build: a daily note', blurb: 'A file that names itself after today', build: true,
          steps: [
            { t: 'learn', h: 'A fresh page every day',
              md: 'Sam starts a new notes file each morning, with the date in its name, and types the same heading every time. You can take that job away.\n\nIn this build, the file’s name and its first lines all come from variables. Run the same lines tomorrow, and you’d get tomorrow’s file.' },
            { t: 'code', setup: '@files', show: true, say: true, q: 'Stage 1. Work out the file’s name from today’s date, and show it.',
              md: '- Put today’s date in `$today`, in the form 2026-12-09.\n- Use `$today` to make `$path`, which should hold `Documents\\2026-12-09.txt`.\n- Show `$path`.', starter: ``,
              must: [[/\$today\b[^\n]*=[^\n]*(get-date|datetime)/i, 'Get the date from the PC, with `Get-Date`, so that it’s right tomorrow too.'], [/\$path\s*=[^\n]*\$\(?\{?today/i, 'Build `$path` out of `$today`, inside double quotes.']],
              nudge: '`Get-Date -Format` gives the date as text. Then double quotes fill `$today` in.',
              hint: '`$today = Get-Date -Format yyyy-MM-dd`, `$path = "Documents\\$today.txt"`, then `$path`.',
              sol: PS_N1 },
            { t: 'code', setup: '@files', carry: true, q: 'Stage 2. Make the file at `$path`, with two lines in it.',
              md: '- The first line is `Notes for 2026-12-09`.\n- The second counts what’s in Downloads: `Downloads: 11 files`.\n\nBoth the date and the 11 should come from the PC, not from you.',
              starter: PS_N1 + '\n',
              must: [[/(set-content|out-file|new-item|>)[^\n]*\$path|\$path[^\n]*(set-content|out-file)/i, 'Use `$path` for the file’s name.'], [/\.count|measure-object/i, 'Count the files with `.Count`, so the number is right tomorrow as well.']],
              nudge: '`$files = Get-ChildItem Downloads` holds them all, and `$files.Count` is how many. Inside quotes, that needs `$( )`.',
              hint: '`Set-Content $path "Notes for $today"`, `$files = Get-ChildItem Downloads`, then `Add-Content $path "Downloads: $($files.Count) files"`.',
              sol: PS_N2 },
            { t: 'code', setup: '@files', carry: true, show: true, say: true, q: 'Stage 3. Add how much space those files take, then show the whole note.',
              md: 'The third line is `Space used: 7.3 GB`. Let the PC work out the number, in GB, rounded to one decimal place.',
              starter: PS_N2 + '\n',
              must: [[/measure-object|\+=/i, 'Let the PC add up the sizes: send `$files` to `Measure-Object Length -Sum`.']],
              nudge: 'Keep the measuring in a variable: `$m = $files | Measure-Object Length -Sum`. Then `$m.Sum` is the total in bytes.',
              hint: '`$m = $files | Measure-Object Length -Sum`, `$gb = [math]::Round($m.Sum / 1GB, 1)`, `Add-Content $path "Space used: $gb GB"`, then `Get-Content $path`.',
              sol: PS_N2 + '\n$m = $files | Measure-Object Length -Sum\n$gb = [math]::Round($m.Sum / 1GB, 1)\nAdd-Content $path "Space used: $gb GB"\nGet-Content $path',
              why: 'Every fact in that note came from the PC, and nothing in it needs changing tomorrow. In Unit 4 you’ll put lines like these in a script, and run them all with one command.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'ps4', title: 'Decisions, loops and scripts',
      lessons: [
        {
          id: 'ps4l1', title: 'If this, then that', blurb: 'Comparing, and doing one thing or another',
          steps: [
            { t: 'learn', h: 'True, or False',
              md: 'A comparison is a question with two possible answers, `True` or `False`.\n\n`-eq` ignores capitals when it compares text, so `sam` and `Sam` count as equal.',
              code: '5 -gt 3\n"sam" -eq "Sam"\n10 -lt 10' },
            { t: 'learn', h: 'If',
              md: '`if` does something only when a comparison is `True`. The question goes in round brackets, and what to do goes in curly ones.\n\nAt the keyboard, an open curly bracket means there’s more to come. The prompt changes to `>>` until you close it.',
              code: '$free = 4\nif ($free -lt 10) {\n  "Running low on space"\n}' },
            { t: 'learn', h: 'Otherwise',
              md: '`else` covers every other case. `elseif` asks another question first.\n\nPowerShell goes down the list, does the first one that’s true, and skips the rest.',
              code: '$free = 40\nif ($free -lt 10) {\n  "Nearly full"\n} elseif ($free -lt 50) {\n  "Worth a look"\n} else {\n  "Plenty left"\n}' },
            { t: 'choice', q: 'In that example, what would `$free = 5` show?',
              opts: ['Nearly full', 'Worth a look', 'Nearly full, then Worth a look', 'Plenty left'], a: 0,
              why: '5 is less than 10 and less than 50, but only the first match is used.' },
            { t: 'learn', h: 'One equals sign isn’t a question', oops: true,
              md: '`=` puts a value into a variable. Inside an `if`, that changes the variable, and PowerShell doesn’t complain.\n\nHere `$jobs` was 3 and should have been left alone. Use `-eq` to compare.',
              code: '$jobs = 3\nif ($jobs = 0) {\n  "All done"\n} else {\n  "$jobs to do"\n}' },
            { t: 'learn', h: 'Is it there? Does it look like this?',
              md: '`Test-Path` answers `True` if a file or folder exists. Asking first saves a script from an error halfway through.\n\n`-like` compares text with a pattern, where `*` stands for anything.',
              setup: '@files', code: 'Test-Path Documents\\notes.txt\nTest-Path Documents\\secret.txt\n"invoice-1043.pdf" -like "invoice-*"' },
            { t: 'blank', q: 'Make the folder only if it isn’t there already', code: 'if (___ (___ Backup)) {\n  New-Item -ItemType Directory Backup\n}', gaps: ['-not', 'Test-Path'],
              opts: ['-not', 'Test-Path', '-eq', 'Get-Path', '-like'],
              why: '`-not` turns an answer round, so this runs when `Test-Path` says `False`.' },
            { t: 'learn', h: 'Two questions at once',
              md: '`-and` is true when both sides are. `-or` is true when at least one is.\n\nThey work in `Where-Object` too. This finds big files that haven’t changed for six months.',
              setup: '@files', code: '$old = (Get-Date).AddMonths(-6)\nGet-ChildItem Downloads |\n  Where-Object { $_.Length -gt 50MB -and\n    $_.LastWriteTime -lt $old }' },
            { t: 'code', q: 'If there’s a file called old-setup.exe in Downloads, show the words: Old installer found', starter: ``, setup: '@files', show: true, say: true,
              must: [[/if\s*\(/i, 'Use `if`, with the question in round brackets, so the words only show when the file is there.'], [/test-path|get-childitem|get-item|\bls\b|\bdir\b|\bgci\b/i, 'Ask the PC whether the file is there, with `Test-Path`.']],
              hint: '`if (Test-Path Downloads\\old-setup.exe) {`, then the words in quotes, then `}`.',
              sol: 'if (Test-Path Downloads\\old-setup.exe) {\n  "Old installer found"\n}' },
            { t: 'fix', q: 'There are 3 photos to print, but this says the tray is empty. Mend the question it asks.', show: true, say: true,
              starter: '$photos = 3\nif ($photos = 5) {\n  "The tray is empty"\n} else {\n  "$photos to print"\n}',
              mustNot: [[/\(\s*\$photos\s*=\s*\d/i, 'There’s still an `=` inside the `if`, so it puts a new number in `$photos`.']],
              hint: 'It should ask whether `$photos` is 0. Compare with `-eq`, not `=`.',
              sol: '$photos = 3\nif ($photos -eq 0) {\n  "The tray is empty"\n} else {\n  "$photos to print"\n}' }
          ]
        },
        {
          id: 'ps4l2', title: 'Loops, and your first script', blurb: 'Do it to every one, then save it in a file',
          steps: [
            { t: 'learn', h: 'Once for each',
              md: '`foreach` takes a list, and does the same thing with each value in it. The variable in the brackets holds one value at a time.\n\n`1..3` is short for 1, 2, 3.',
              code: 'foreach ($n in 1..3) {\n  "Round $n"\n}' },
            { t: 'learn', h: 'Once for each file',
              md: 'The list can be what a cmdlet gets. This goes through the photos in Downloads, and says how big each one is.\n\nThree files or three thousand, it’s the same few lines.',
              setup: '@files', code: '$photos = Get-ChildItem Downloads\\*.jpg\nforeach ($f in $photos) {\n  "$($f.Name): $([int]($f.Length / 1MB)) MB"\n}' },
            { t: 'blank', q: 'Say good morning to each person', code: '$team = "Jo", "Alex", "Priya"\nforeach (___ in ___) {\n  "Good morning, $person"\n}', gaps: ['$person', '$team'],
              opts: ['$person', '$team', 'person', '$_', '$people'],
              why: 'The new name comes first, and the list it’s taken from comes after `in`.' },
            { t: 'learn', h: 'The same, in a pipeline',
              md: '`ForEach-Object` does something with each object that comes down the pipe. As in `Where-Object`, `$_` is the one being looked at.\n\nUse it on the end of a pipeline. Use `foreach` when there’s more to do for each one.',
              setup: '@files', code: 'Get-ChildItem Downloads\\*.pdf |\n  ForEach-Object { $_.BaseName }' },
            { t: 'learn', h: 'A script is a file of commands',
              md: 'Save your commands in a text file whose name ends in .ps1, and they become a script. Every line runs, in order, from one command.\n\nThis one is called hello.ps1. To run it, put `.\\` in front, which means “the one in this folder”.',
              setup: PS_HELLO + '\n@policy RemoteSigned', code: 'Get-Content hello.ps1\n.\\hello.ps1' },
            { t: 'learn', h: 'Not on a new PC', oops: true,
              md: 'A Windows PC won’t run scripts at all until it’s told to. It stops you running one by accident.\n\nThe setting is called the execution policy, and on a new PC it’s `Restricted`.',
              setup: PS_HELLO, code: '.\\hello.ps1\nGet-ExecutionPolicy' },
            { t: 'learn', h: 'Letting your own run',
              md: '`RemoteSigned` lets scripts you wrote yourself run, and still stops ones downloaded from the internet unless they’re signed by their maker. `-Scope CurrentUser` changes it for you, and nobody else.\n\nPowerShell asks if you’re sure, and `Y` says yes. You only do this once.',
              setup: PS_HELLO, code: 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY\n.\\hello.ps1' },
            { t: 'choice', q: 'A website says to paste in a script, and to set the execution policy to `Bypass` so that nothing gets in its way. What should you do?',
              opts: ['Leave it, unless you’ve read it and know what each line does', 'Run it, since PowerShell will stop anything that’s dangerous', 'Run it as an administrator, so that it finishes without errors', 'Rename it from .ps1 to .txt first, and then run it as normal'], a: 0,
              why: 'A script can do anything you can, and the policy isn’t a guard: it only prevents accidents. Reading a script before you run it is what keeps you safe.' },
            { t: 'code', asScript: true, setup: '@script greet.ps1', show: true, say: true,
              q: 'Write greet.ps1, a script that says good morning to Jo, Alex and Priya.',
              md: 'Put the three names in a list, and use a loop that shows a line for each, such as `Good morning, Jo`.\n\nThis time you’re in an editor. Write the whole script, then press Run.', starter: '# greet.ps1\n',
              must: [[/foreach|for\s*\(|%\s*\{/i, 'It says the right things, but without a loop. Put the names in a list, and use `foreach` to go through it.']],
              hint: '`$team = "Jo", "Alex", "Priya"`, then `foreach ($person in $team) {`, `"Good morning, $person"`, and `}`.',
              sol: '# greet.ps1\n$team = "Jo", "Alex", "Priya"\nforeach ($person in $team) {\n  "Good morning, $person"\n}' }
          ]
        },
        {
          id: 'ps4l3', title: 'Build: tidy the Downloads folder', blurb: 'A script that moves the photos where they belong', build: true,
          steps: [
            { t: 'learn', h: 'One command, and it’s tidy',
              md: 'Sam’s Downloads folder has photos, PDFs and installers all mixed up. You’ll write tidy.ps1, a script that sorts out the photos, and that Sam can run again whenever it gets messy.\n\nYou’re in an editor for this one. Run saves the script in Downloads and runs it there, on a fresh copy of the folder each time.' },
            { t: 'code', asScript: true, setup: PS_TIDY, q: 'Stage 1. If there’s no folder called Pictures here, make one.',
              md: 'The photos need somewhere to go. Ask whether the folder is there first, so that the script still works the second time it’s run.', starter: ``,
              must: [[/if\s*\(/i, 'Ask first, with `if` and `Test-Path`. Without that, the script gives an error the second time it runs.'], [/test-path/i, 'Ask whether the folder is there with `Test-Path`.']],
              nudge: '`-not` turns the answer round: do it if the folder is not there.',
              hint: '`if (-not (Test-Path Pictures)) {`, `New-Item -ItemType Directory Pictures`, `}`.',
              sol: PS_T1 },
            { t: 'code', asScript: true, setup: PS_TIDY, carry: true, show: true, showMsg: 'The script ran, but it didn’t rehearse all three moves. It should say “What if” for each of the three photos, and move nothing yet.',
              q: 'Stage 2. Rehearse moving the photos into Pictures.',
              md: '- Get every .jpg file here into `$photos`.\n- Loop through them, and move each one into Pictures, with `-WhatIf` on the end.\n\nIt should say what it would do with each of the three photos.',
              starter: PS_T1 + '\n',
              must: [[/\$photos\s*=/i, 'Get the photos into a variable called `$photos` first. Stage 3 counts them.'], [/-whatif/i, 'Put `-WhatIf` on the end of `Move-Item`. This stage is the rehearsal.']],
              nudge: '`Get-ChildItem *.jpg` gets them. Each file’s `FullName` is its whole path, which is the safest thing to give `Move-Item`.',
              hint: '`$photos = Get-ChildItem *.jpg`, then `foreach ($p in $photos) {`, `Move-Item $p.FullName Pictures -WhatIf`, `}`.',
              sol: PS_T2 },
            { t: 'code', asScript: true, setup: PS_TIDY, carry: true, show: true, say: true,
              q: 'Stage 3. The rehearsal looks right, so do it for real, and say how many moved.',
              md: '- Take `-WhatIf` out.\n- After the loop, show `Moved 3 photos`, with the 3 counted by the script.',
              starter: PS_T2 + '\n',
              must: [[/\$\(\s*\$photos\.count\s*\)|\$photos\.count|\$photos\s*\|\s*measure/i, 'Let the script count them, with `$photos.Count`, so that it’s right next time as well.']],
              nudge: 'Inside quotes, `$photos.Count` needs `$( )` round it.',
              hint: 'Delete `-WhatIf`, then add `"Moved $($photos.Count) photos"` as the last line.',
              showMsg: 'The photos have moved. Now show the words: Moved 3 photos',
              sol: PS_T2.replace(' -WhatIf', '') + '\n"Moved $($photos.Count) photos"',
              why: 'That completes Level 1. You’ve gone from one cmdlet to a script that asks, loops, acts and reports, and it’ll work just as well on a folder with three thousand photos in it.' }
          ]
        }
      ]
    }
  ]
};
