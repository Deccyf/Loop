/* IT support, Level 3 (units it9 to it12): looking after Windows, on the same practice PC as Levels 1 and 2.
   Permissions on folders and shares (icacls, net localgroup, net share), the registry and Group Policy read safely (reg, gpresult,
   gpupdate), scheduled tasks and event logs (schtasks, Get-ScheduledTask, Get-WinEvent), and updates, restore points and backups
   (Get-HotFix, Checkpoint-Computer, robocopy to the file server's Backups share, Get-FileHash).
   Level 3 adds to the setup: @gpo POLICY (Group Policy sets the execution policy, as MachinePolicy), and @overnight (PhotoSync's
   updater restarted the PC at three in the morning, as its scheduled task does, and the System log says so).
   Judging is as before, and now also covers local groups, permissions changed with icacls, shares, the registry, scheduled tasks,
   restore points and what is in the backup. */
var IT3_REP = '@admin\nmkdir C:\\Reports\nnet localgroup Accounts /add\nnet localgroup Accounts Jo /add';
var IT3_TEAM = '@admin\n@user Alex';
var IT3_RUN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
var IT3_CV = '"HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion"';
var IT3_POL = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\PowerShell';
var IT3_B = '@map B \\\\files\\Backups';
var IT3_F1 = 'net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts Alex /add\nmkdir C:\\Finance\nicacls C:\\Finance';
var IT3_F2 = IT3_F1 + '\nicacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove Users\nicacls C:\\Finance /remove "Authenticated Users"\nicacls C:\\Finance /grant Accounts:(OI)(CI)M\nicacls C:\\Finance';
var IT3_R1 = 'reg query ' + IT3_RUN + '\nreg export ' + IT3_RUN + ' Desktop\\run-backup.reg';
var IT3_R2 = IT3_R1 + '\nreg delete ' + IT3_RUN + ' /v PhotoSync\ny\nreg query ' + IT3_RUN;
var IT3_E1 = '$e = Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=1074}\n$e | Format-List TimeCreated, Message';
var IT3_E2 = IT3_E1 + '\nGet-ScheduledTask -TaskPath \\\nGet-ScheduledTaskInfo -TaskName "PhotoSync Updater"';
var IT3_K1 = 'robocopy C:\\Users\\Sam\\Documents B:\\OFFICE-PC14\\Documents /e';
var IT3_K2 = IT3_K1 + '\nCheckpoint-Computer -Description "Before printer driver"\nGet-ComputerRestorePoint';
COURSE_IT.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'it9', title: 'Who may do what',
    lessons: [
      {
        id: 'it9l1', title: 'Permissions on folders', blurb: 'icacls, groups, and what a folder passes down',
        steps: [
          { t: 'learn', h: 'A list on every folder',
            md: 'Every file and folder on a Windows drive carries a list of who may do what with it: open it, change it, or do anything at all. Windows checks the list every time someone opens the file, whatever program they use.\n\n`icacls` and a folder’s name shows its list. Each line is one entry: an account or a group, a colon, then letters in brackets.',
            code: 'icacls Documents' },
          { t: 'learn', h: 'Reading an entry', fig: 'it-acl',
            md: 'The last letters say what’s allowed: `F` is full control, `M` is modify (read, change and delete), `RX` is read and run programs, `R` is read only, and `W` is write.\n\nThe letters before them say where the entry reaches. `(OI)` passes it on to the files inside, and `(CI)` to the folders inside. `(I)` means the entry is inherited: it comes from the folder above.' },
          { t: 'choice', q: 'What does `BUILTIN\\Users:(OI)(CI)(RX)` on a folder allow?',
            opts: ['Everyday accounts may read what’s in it, and run programs there', 'Everyday accounts may change or delete anything in it', 'Everyday accounts may open the folder, but none of its files', 'Everyday accounts are kept out of the folder altogether'], a: 0,
            why: '`RX` is read and run, and `(OI)(CI)` passes it on to everything inside. `BUILTIN\\Users` is the group that every everyday account is in.' },
          { t: 'learn', h: 'A new folder inherits',
            md: 'A new folder takes its list from the folder it’s made in. Made at the top of drive C, it inherits five entries, all marked `(I)`.\n\nLook at the two for Authenticated Users, which means anyone signed in to the PC: `M`. In a new folder at the top of C, anyone who can sign in can change and delete what’s there. That suits a scratch folder for everyone, and not the accounts.',
            setup: '@admin', code: 'mkdir C:\\Reports\nicacls C:\\Reports' },
          { t: 'learn', h: 'Access is denied', oops: true,
            md: 'Sam’s everyday account can’t open Jo’s profile folder, and can’t even read its list. icacls says so, and counts the folder as one it failed to process. That’s the list working as it should.',
            code: 'icacls C:\\Users\\Jo' },
          { t: 'blank', q: 'The entry that lets the Accounts group change files, but not the permissions', code: `OFFICE-PC14\\Accounts:(OI)(CI)(___)`, gaps: ['M'],
            opts: ['M', 'F', 'R', 'RX'],
            why: '`M` is modify: read, change and delete. `F` would also let them change the permissions, and lock everyone else out.' },
          { t: 'learn', h: 'Groups, not people',
            md: 'Give permissions to a group, and put people in the group. When someone joins the team, one command adds them and they get everything the team has. When they leave, one command takes it all away.\n\n`net localgroup` with a new name and `/add` makes a group on this PC. With a person’s name as well, it puts them in it.',
            setup: '@admin', code: 'net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts' },
          { t: 'choice', q: 'Alex joins the accounts team. Why is a group better than giving Alex permissions on each folder?',
            opts: ['One command puts Alex in the group, with everything the team has', 'Permissions given to a person stop working at each new password', 'A folder’s list can only ever hold a handful of names', 'Folders that groups can open are faster over the network'], a: 0,
            why: 'The folders already list the group. Joining or leaving the team is then one change, and nothing is missed or left behind.' },
          { t: 'code', q: 'In this administrator’s Command Prompt, make a group called Accounts with Jo and Alex in it, then show who’s in it.', starter: ``, setup: IT3_TEAM, show: true,
            hint: '`net localgroup Accounts /add`, then `net localgroup Accounts Jo /add` and `net localgroup Accounts Alex /add`, then `net localgroup Accounts`.',
            sol: `net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts Alex /add\nnet localgroup Accounts` }
        ]
      },
      {
        id: 'it9l2', title: 'Changing permissions, and shares', blurb: 'icacls /grant and /remove, inheritance, and the share on top',
        steps: [
          { t: 'learn', h: 'Giving access: /grant',
            md: '`/grant`, a name, a colon, then letters gives access. `Accounts:(OI)(CI)M` gives the Accounts group modify, passed on to everything inside. Changing a folder’s list needs an administrator, or the folder’s owner.\n\nThe new entry has no `(I)`: it belongs to this folder itself, so it comes first.',
            setup: IT3_REP, code: 'icacls C:\\Reports /grant Accounts:(OI)(CI)M\nicacls C:\\Reports' },
          { t: 'learn', h: 'Least privilege',
            md: 'Give each person, and each group, the least that lets them do the job. The accounts team needs to change spreadsheets, so `M`. `F` would also let them change who else may get in, and even lock IT out.\n\nThe same rule chose everyday accounts over administrators in Level 1. Less access means less harm from a mistake, or from an attacker using someone’s account.' },
          { t: 'choice', q: 'Reception needs to read the price lists in a folder, and nothing more. Which permission do they get?',
            opts: ['`RX`: read, and run, and nothing else', '`M`: so they can correct any mistakes', '`F`: so they never need to ask IT again', '`W`: so the prices are always up to date'], a: 0,
            why: 'Read is the job, so read is the permission. If reception later needs to change the lists, that’s a request with a reason.' },
          { t: 'learn', h: 'Inherited entries stay', oops: true,
            md: '`/remove` and a name takes away that name’s entries on the folder itself. Inherited entries, marked `(I)`, belong to the folder above, and `/remove` leaves them alone. icacls says it worked, and Users can still read the folder.',
            setup: IT3_REP, code: 'icacls C:\\Reports /remove Users\nicacls C:\\Reports' },
          { t: 'learn', h: 'Stop inheriting',
            md: '`/inheritance:d` stops the folder taking entries from above, and keeps a copy of the ones it had, as its own. Now `/remove` works on them.\n\n`/inheritance:r` drops the inherited entries and keeps no copy. On a folder with no entries of its own, that leaves nobody able to open it, so `d` is the safer one.',
            setup: IT3_REP, code: 'icacls C:\\Reports /inheritance:d\nicacls C:\\Reports /remove Users\nicacls C:\\Reports' },
          { t: 'order', q: 'Put the commands in order, to take Users off a new folder’s list and check.',
            lines: ['mkdir C:\\Finance', 'icacls C:\\Finance /inheritance:d', 'icacls C:\\Finance /remove Users', 'icacls C:\\Finance'],
            why: 'Make it, stop it inheriting, and only then remove: before that, the Users entry belongs to the folder above. Look last, to check.' },
          { t: 'learn', h: 'A share has its own list', fig: 'it-share',
            md: 'Sharing a folder puts a second list in front of it: the share’s, which only counts over the network. Someone opening the folder from another PC has to pass both, the share’s list and then the folder’s own, and the stricter of the two wins.\n\n`net share`, a name, `=` and a folder shares it. `/grant:` says who may use it, with `READ`, `CHANGE` or `FULL`.',
            setup: IT3_REP, code: 'net share Reports=C:\\Reports /grant:Accounts,CHANGE\nnet share Reports' },
          { t: 'choice', q: 'The share gives Everyone `READ`, and the folder gives Accounts `M`. What can Jo, who is in Accounts, do from another PC?',
            opts: ['Read the files, and nothing more', 'Change and delete the files there', 'Nothing at all, as the two lists disagree', 'Change files, as the folder’s list allows'], a: 0,
            why: 'Over the network both lists count, and the stricter wins: read. Sitting at the PC itself, only the folder’s own list counts, so Jo could change files there.' },
          { t: 'learn', h: 'Every share on the PC',
            md: '`net share` on its own lists the PC’s shares. `C$`, `ADMIN$` and `IPC$` are Windows’ own, for administrators working from another PC: leave them alone.',
            code: 'net share' },
          { t: 'code', q: 'C:\\Reports is for the Accounts group. Give the group modify on it, passed on to everything inside. Then share it as Reports, with CHANGE for Accounts, and show the share.', starter: ``, setup: IT3_REP, show: true,
            hint: '`icacls C:\\Reports /grant Accounts:(OI)(CI)M`, then `net share Reports=C:\\Reports /grant:Accounts,CHANGE`, then `net share Reports`.',
            sol: `icacls C:\\Reports /grant Accounts:(OI)(CI)M\nnet share Reports=C:\\Reports /grant:Accounts,CHANGE\nnet share Reports` }
        ]
      },
      {
        id: 'it9l3', title: 'Build: a folder for the accounts team', blurb: 'Three stages: the group, the folder’s own list, the share', build: true,
        steps: [
          { t: 'learn', h: 'Theirs, and nobody else’s',
            md: 'Jo and Alex, the accounts team, need a folder on OFFICE-PC14 for the payroll spreadsheets: theirs to change, nobody else’s to read, and reachable from their own PCs. Administrators keep full control, so IT can still help.\n\nThis build has three stages, and your commands carry over. You have an administrator’s Command Prompt open.',
            setup: IT3_TEAM, code: 'net localgroup' },
          { t: 'code', setup: IT3_TEAM, show: true, q: 'Stage 1. Make a group called Accounts, with Jo and Alex in it. Then make the folder C:\\Finance, and show its permissions.', starter: ``,
            nudge: 'A new group with `/add`, the two people put in it, then `mkdir` and a look with `icacls`.',
            hint: '`net localgroup Accounts /add`, `net localgroup Accounts Jo /add`, `net localgroup Accounts Alex /add`, `mkdir C:\\Finance`, then `icacls C:\\Finance`.',
            sol: IT3_F1 },
          { t: 'code', setup: IT3_TEAM, carry: true, show: true, q: 'Stage 2. Anyone signed in can change C:\\Finance. Stop it inheriting, keeping a copy. Remove Users and Authenticated Users, give Accounts modify passed on to everything inside, and show its permissions again.',
            starter: IT3_F1 + '\n',
            nudge: 'Inherited entries can’t be removed until the folder stops inheriting. A name with a space in it needs quotes.',
            hint: '`icacls C:\\Finance /inheritance:d`, `icacls C:\\Finance /remove Users`, `icacls C:\\Finance /remove "Authenticated Users"`, `icacls C:\\Finance /grant Accounts:(OI)(CI)M`, then `icacls C:\\Finance`.',
            sol: IT3_F2 },
          { t: 'code', setup: IT3_TEAM, carry: true, show: true, q: 'Stage 3. Share it as Finance, with CHANGE for Accounts alone, and show the share.',
            starter: IT3_F2 + '\n',
            nudge: '`net share`, the share’s name, `=` and the folder, then `/grant:` with the group and how much.',
            hint: '`net share Finance=C:\\Finance /grant:Accounts,CHANGE`, then `net share Finance`.',
            sol: IT3_F2 + '\nnet share Finance=C:\\Finance /grant:Accounts,CHANGE\nnet share Finance',
            why: 'Least privilege, twice over: the folder lets Accounts change files and nobody else in, and the share lets only Accounts through. Next month, a new starter in accounts is one `net localgroup` command.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'it10', title: 'The registry and Group Policy',
    lessons: [
      {
        id: 'it10l1', title: 'The registry, read safely', blurb: 'reg query, a backup with reg export, and putting it back',
        steps: [
          { t: 'learn', h: 'Windows’ settings, in one place',
            md: 'The registry is where Windows, and most programs, keep their settings. It’s arranged like folders: keys hold values, and keys sit inside other keys. `HKLM`, HKEY_LOCAL_MACHINE, is for the whole PC, and `HKCU`, HKEY_CURRENT_USER, for whoever is signed in.\n\nA wrong change can stop a program, or Windows, from starting. Support staff read the registry far more often than they change it, and `reg query` reads it. `/v` picks one value.',
            code: 'reg query ' + IT3_CV + ' /v DisplayVersion' },
          { t: 'learn', h: 'What starts at sign-in',
            md: 'Programs that start by themselves when someone signs in are often listed in a key called Run. This one is Sam’s own, in HKCU: OneDrive, and PhotoSync, the photo uploader from Level 1.\n\nEach value has a name, a type, and its data: here, the program to start and what it’s told.',
            code: 'reg query ' + IT3_RUN },
          { t: 'choice', q: 'A program starts for everyone who signs in to the PC, not just Sam. Where is its Run entry most likely to be?',
            opts: ['In `HKLM`, the part that is for the whole PC', 'In `HKCU`, the part that is for Sam alone', 'In the Startup folder inside Sam’s Documents', 'In the list that `net localgroup Users` shows'], a: 0,
            why: 'HKEY_LOCAL_MACHINE belongs to the PC, so its Run key starts programs for everyone. Each person’s HKCU is their own.' },
          { t: 'learn', h: 'Not always the whole truth', oops: true,
            md: 'The registry holds whatever programs wrote there, and some of it is old. On Windows 11, ProductName still says Windows 10, because Microsoft left it as it was. CurrentBuild, 26200, is the number to trust, and `winver` or `systeminfo` give the name properly.',
            code: 'reg query ' + IT3_CV + ' /v ProductName\nreg query ' + IT3_CV + ' /v CurrentBuild' },
          { t: 'learn', h: 'Whose HKCU?',
            md: 'Run as administrator signs in as ITAdmin, so in an administrator’s Command Prompt, HKCU is ITAdmin’s own registry, not Sam’s: no PhotoSync here. To look at Sam’s settings, use Sam’s own Command Prompt.',
            setup: '@admin', code: 'whoami\nreg query ' + IT3_RUN },
          { t: 'learn', h: 'A backup first',
            md: 'Before changing a key, save it: `reg export`, the key, then a file name ending `.reg`. `reg delete` with `/v` and a value’s name deletes the value, after asking.\n\nIf that turns out to be a mistake, `reg import` and the file puts it all back. For a program that starts at sign-in, Task Manager’s Startup apps page can also switch it off without deleting anything.',
            code: 'reg export ' + IT3_RUN + ' run.reg\nreg delete ' + IT3_RUN + ' /v PhotoSync\ny\nreg import run.reg\nreg query ' + IT3_RUN },
          { t: 'learn', h: 'From PowerShell',
            md: 'In PowerShell, `HKCU:` and `HKLM:` are drives, and `Get-ItemProperty` shows a key’s values as the properties of an object, with a few of PowerShell’s own, whose names start PS.',
            setup: '@ps', code: 'Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' },
          { t: 'blank', q: 'Save the Run key in a file, before changing it', code: `reg ___ HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run run.reg`, gaps: ['export'],
            opts: ['export', 'query', 'delete', 'add'],
            why: '`reg export` writes the key and everything in it to a `.reg` file, which `reg import` reads back.' },
          { t: 'code', q: 'PhotoSync slows Sam’s PC from the moment Sam signs in, and Sam doesn’t need it to start by itself. Save the Run key in run.reg on Sam’s Desktop, remove PhotoSync from it, and show the key again.', starter: ``, show: true,
            hint: '`reg export ' + IT3_RUN + ' Desktop\\run.reg`, then `reg delete ' + IT3_RUN + ' /v PhotoSync` and `y`, then `reg query` the key.',
            sol: 'reg export ' + IT3_RUN + ' Desktop\\run.reg\nreg delete ' + IT3_RUN + ' /v PhotoSync\ny\nreg query ' + IT3_RUN }
        ]
      },
      {
        id: 'it10l2', title: 'Group Policy', blurb: 'Settings from above: what applies, and what you can’t change',
        steps: [
          { t: 'learn', h: 'Settings from above',
            md: 'Group Policy lets an organisation set Windows’ settings once, for many PCs and people: password rules, what people may change, which scripts may run. On a business network the policies come from the network’s own servers, which Level 4 looks at. A PC on its own, like OFFICE-PC14, has Local Group Policy, edited in `gpedit.msc`.\n\nA setting made by policy wins over one made on the PC, and comes back if someone changes it by hand.',
            code: 'gpedit.msc' },
          { t: 'learn', h: 'A setting that won’t change', oops: true,
            md: 'Sam’s scripts won’t run, and Set-ExecutionPolicy doesn’t help. `Get-ExecutionPolicy -List` shows why: MachinePolicy, the scope that Group Policy sets, says AllSigned, and it outranks every other scope. Setting your own scope works, and makes no difference, as the red text says. Its FullyQualifiedErrorId, ExecutionPolicyOverride, is the name to search for.',
            setup: '@ps\n@gpo AllSigned', code: 'Get-ExecutionPolicy -List\nSet-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY' },
          { t: 'choice', q: 'MachinePolicy says AllSigned, so Sam’s own script won’t run. What do you do?',
            opts: ['Ask whoever looks after the policy, as it’s their decision', 'Set the CurrentUser scope again, as an administrator', 'Delete the policy’s value from the registry by hand', 'Run the script from inside Command Prompt instead'], a: 0,
            why: 'A policy is a decision someone made for the whole office. Getting round it on one PC undoes their decision, and the next refresh of policy puts it back anyway.' },
          { t: 'learn', h: 'Where policy keeps it',
            md: 'Policies are written into the registry, under keys called Policies, and this one is behind the execution policy. Deleting it by hand is no fix: the next time policy is applied, at a restart or sign-in or the regular refresh, it’s written back.',
            setup: '@gpo AllSigned', code: 'reg query ' + IT3_POL },
          { t: 'learn', h: 'What applied: gpresult /r',
            md: '`gpresult /r` reports which policies reached this PC and this person. The computer’s half needs an administrator’s Command Prompt. On a business network it names each policy and where it came from; on OFFICE-PC14 it says Local Group Policy.',
            setup: '@admin\n@gpo AllSigned', code: 'gpresult /r' },
          { t: 'learn', h: 'Fetch it now: gpupdate',
            md: '`gpupdate /force` applies every policy again, straight away, rather than waiting. Once whoever looks after the policy has changed it, this is how a PC gets the change now.\n\nIt also puts back whatever was changed by hand. Here the policy’s value is deleted, and comes back.',
            setup: '@admin\n@gpo AllSigned', code: 'reg delete ' + IT3_POL + ' /v ExecutionPolicy /f\ngpupdate /force\nreg query ' + IT3_POL },
          { t: 'order', q: 'Sam’s setting keeps changing back. Put the steps in order.',
            lines: ['Get-ExecutionPolicy -List', 'gpresult /r', 'Ask whoever looks after the policy', 'gpupdate /force'],
            why: 'See what’s set, find the policy that sets it, let its owner decide, then fetch the change.' },
          { t: 'type', q: 'Type the command that applies every Group Policy again, straight away.', answers: ['gpupdate /force', 'GPUPDATE /FORCE', 'gpupdate /Force'],
            why: '`gpupdate` on its own applies only what has changed. `/force` applies it all again.' },
          { t: 'code', q: 'In this administrator’s PowerShell, show the execution policy at every scope, then which Group Policy applied, then apply policy again.', starter: ``, setup: '@ps\n@admin\n@gpo AllSigned', show: 'all',
            hint: '`Get-ExecutionPolicy -List`, then `gpresult /r`, then `gpupdate /force`. Programs such as gpresult run in PowerShell too.',
            sol: `Get-ExecutionPolicy -List\ngpresult /r\ngpupdate /force` }
        ]
      },
      {
        id: 'it10l3', title: 'Build: slow to start, and a script that won’t run', blurb: 'Three stages: look and save, remove, then find the policy', build: true,
        steps: [
          { t: 'learn', h: 'Two complaints',
            md: 'Sam’s ticket: “My PC takes ages to get going after I sign in, and since last week my morning script won’t run.” You’re at Sam’s PC, in Sam’s own Command Prompt, so HKCU is Sam’s.\n\nThis build has three stages, and your commands carry over. Change nothing you haven’t saved first.',
            setup: '@gpo AllSigned', code: 'whoami' },
          { t: 'code', setup: '@gpo AllSigned', show: 'all', q: 'Stage 1. Show what starts when Sam signs in, from the Run key in HKCU. Then save the key in run-backup.reg on Sam’s Desktop.', starter: ``,
            nudge: '`reg query` reads a key, and `reg export` saves it in a file, before anything changes.',
            hint: '`reg query ' + IT3_RUN + '`, then `reg export ' + IT3_RUN + ' Desktop\\run-backup.reg`.',
            sol: IT3_R1 },
          { t: 'code', setup: '@gpo AllSigned', carry: true, show: true, q: 'Stage 2. Sam doesn’t need PhotoSync to start by itself. Remove it from the Run key, and show the key again.',
            starter: IT3_R1 + '\n',
            nudge: '`reg delete`, the key, then `/v` and the value’s name. It asks first.',
            hint: '`reg delete ' + IT3_RUN + ' /v PhotoSync`, `y`, then `reg query ' + IT3_RUN + '`.',
            sol: IT3_R2 },
          { t: 'code', setup: '@gpo AllSigned', carry: true, show: true, q: 'Stage 3. Now the script. Start PowerShell and show the execution policy at every scope. Then show the policy’s own key, ' + IT3_POL + ', for the ticket.',
            starter: IT3_R2 + '\n',
            nudge: 'In PowerShell, `Get-ExecutionPolicy` with `-List` shows every scope. `reg query` works there too.',
            hint: '`powershell`, `Get-ExecutionPolicy -List`, then `reg query ' + IT3_POL + '`.',
            sol: IT3_R2 + '\npowershell\nGet-ExecutionPolicy -List\nreg query ' + IT3_POL,
            why: 'That’s as far as you should go. The script needs signing, or the policy needs changing, and both are for whoever looks after it: the ticket says so, with the evidence. PhotoSync’s value is saved in run-backup.reg if Sam misses it.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'it11', title: 'Scheduled tasks and event logs',
    lessons: [
      {
        id: 'it11l1', title: 'Scheduled tasks', blurb: 'What runs by itself, when, and how to stop it',
        steps: [
          { t: 'learn', h: 'Jobs that run themselves',
            md: 'Task Scheduler runs programs at set times, or when something happens: at start-up, at sign-in, when the PC is idle. Windows uses it for its own upkeep, and many programs add tasks of their own, to update themselves.\n\n`schtasks` lists the tasks, folder by folder, with when each runs next and its status.',
            code: 'schtasks' },
          { t: 'learn', h: 'One task in full',
            md: '`/tn` picks one task by name, in quotes if it has spaces, and `/v /fo list` shows everything about it. The lines that matter most: Last Run Time and Last Result (0 means it worked), Task To Run, Run As User, and the schedule.',
            code: 'schtasks /query /tn "PhotoSync Updater" /v /fo list' },
          { t: 'choice', q: 'PhotoSync Updater runs at 03:00 every day, and its Task To Run ends with `/restart`. What does Sam find each morning?',
            opts: ['A PC that restarted overnight, closing whatever was left open', 'A PC that shut down overnight, and needs switching on again', 'A PC still running everything just as Sam left it last night', 'A PC that installed last night’s Windows updates by itself'], a: 0,
            why: 'The updater restarts the PC to finish its own update, every night. Anything unsaved is lost, which is a ticket waiting to happen.' },
          { t: 'learn', h: 'Tasks in PowerShell',
            md: '`Get-ScheduledTask` lists tasks as objects: TaskPath is the folder, and State is Ready, Running or Disabled. `Get-ScheduledTaskInfo` adds when one last ran, its result, and when it runs next.',
            setup: '@ps', code: 'Get-ScheduledTask -TaskPath \\\nGet-ScheduledTaskInfo -TaskName "PhotoSync Updater"' },
          { t: 'learn', h: 'Disable, don’t delete',
            md: '`schtasks /change`, the task, and `/disable` stops it running and keeps it, so that `/enable` can switch it back on if it turns out to matter. `Disable-ScheduledTask` does the same in PowerShell.\n\nAnyone can change their own tasks. Windows’ tasks, and other people’s, need an administrator.',
            code: 'schtasks /change /tn "PhotoSync Updater" /disable\nschtasks /query /tn "PhotoSync Updater"' },
          { t: 'learn', h: 'A task of your own',
            md: '`/create` makes a task: `/tn` is its name, `/tr` the program to run, `/sc` how often (`daily`, `weekly`, `onlogon` and more), and `/st` the time. Here a script of Sam’s copies the day’s work every evening at half past five.',
            code: 'schtasks /create /tn "Evening backup" /tr C:\\Scripts\\backup.cmd /sc daily /st 17:30\nschtasks /query /tn "Evening backup"' },
          { t: 'blank', q: 'Stop the task running, and keep it', code: `schtasks /change /tn "PhotoSync Updater" ___`, gaps: ['/disable'],
            opts: ['/disable', '/delete', '/end', '/stop'],
            why: '`/disable` keeps the task, switched off. `/end` only stops one that is running now, and `/delete` belongs to `schtasks /delete`.' },
          { t: 'code', q: 'Sam’s PC restarts every night at three. List the scheduled tasks, look at PhotoSync Updater in full, then disable it.', starter: ``,
            hint: '`schtasks`, then `schtasks /query /tn "PhotoSync Updater" /v /fo list`, then `schtasks /change /tn "PhotoSync Updater" /disable`.',
            sol: `schtasks\nschtasks /query /tn "PhotoSync Updater" /v /fo list\nschtasks /change /tn "PhotoSync Updater" /disable` }
        ]
      },
      {
        id: 'it11l2', title: 'Event logs', blurb: 'What Windows wrote down: logs, levels, and Get-WinEvent',
        steps: [
          { t: 'learn', h: 'Windows keeps a diary',
            md: 'Windows writes down what happens in event logs: services starting, updates installing, programs crashing, sign-ins failing. Event Viewer, `eventvwr`, shows them. Under Windows Logs, the ones that matter most are System for Windows itself, Application for programs, Security for sign-ins, and Setup for updates.\n\nEach event has a level: Critical, Error, Warning or Information.',
            code: 'eventvwr' },
          { t: 'learn', h: 'The newest: Get-WinEvent',
            md: '`Get-WinEvent -LogName System -MaxEvents 5` shows the five newest events in the System log, grouped by the provider that wrote them. Id is the event’s number, which is how support staff look one up, and the level runs from Critical and Error down to Information.',
            setup: '@ps', code: 'Get-WinEvent -LogName System -MaxEvents 5' },
          { t: 'learn', h: 'Just the problems',
            md: '`-FilterHashtable` filters in the log itself, before anything comes back. Its keys go inside `@{ }`, with `;` between them. Level 1 is Critical, 2 is Error, 3 is Warning and 4 is Information.',
            setup: '@ps', code: 'Get-WinEvent -FilterHashtable @{LogName=\'System\'; Level=1}\nGet-WinEvent -FilterHashtable @{LogName=\'System\'; Level=2}' },
          { t: 'choice', q: 'Kernel-Power, Id 41, Critical: “The system has rebooted without cleanly shutting down first.” What does it tell you?',
            opts: ['Windows stopped without shutting down: a crash, a freeze or a power cut', 'Someone chose Restart from the Start menu and waited for it', 'Windows Update restarted the PC on schedule to finish updating', 'The PC was shut down overnight, with Fast Startup switched on'], a: 0,
            why: 'Event 41 means Windows never got to shut down. The 6008 just after it says when the last clean run ended, which narrows down when it happened.' },
          { t: 'learn', h: 'One event in full',
            md: 'In the table, a long message is cut short. `Format-List` with the properties you want shows it whole. Event 1074 is written when something asks Windows to restart or shut down, and it names the program and the account.',
            setup: '@ps\n@overnight', code: '$e = Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=1074}\n$e | Format-List TimeCreated, Message' },
          { t: 'learn', h: 'Noise, and signal',
            md: 'Every PC logs warnings and errors that don’t matter. DNS Client’s 1014, when a name doesn’t answer, is one of the commonest. Read the log against the complaint: when did it happen, and what was written then? An Error from last month is rarely today’s problem.',
            setup: '@ps', code: 'Get-WinEvent -FilterHashtable @{LogName=\'System\'; Level=3}' },
          { t: 'learn', h: 'The Security log', oops: true,
            md: 'Failed sign-ins (4625) and lock-outs (4740) are in the Security log, which only an administrator may read. From an everyday PowerShell, Get-WinEvent refuses, and its FullyQualifiedErrorId names the reason: UnauthorizedAccessException.',
            setup: '@ps', code: 'Get-WinEvent -LogName Security -MaxEvents 3' },
          { t: 'learn', h: 'Who was locked out',
            md: 'In an administrator’s PowerShell, the Security log shows yesterday’s lock-out: ten failed tries for Jo, then 4740. The level of each says Information. In Event Viewer, their Keywords column tells them apart: Audit Failure for the tries, and Audit Success for the lock-out, because Windows did lock the account.',
            setup: '@ps\n@admin', code: 'Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740}\n(Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4625}).Count' },
          { t: 'blank', q: 'Only the errors in the System log', code: `Get-WinEvent -FilterHashtable @{LogName='System'; Level=___}`, gaps: ['2'],
            opts: ['2', '1', '3', '4'],
            why: 'Level 2 is Error. 1 is Critical, 3 is Warning and 4 is Information.' },
          { t: 'code', q: 'In this administrator’s PowerShell, show the three newest events in the System log, then its Critical events (level 1), then the lock-outs (event 4740) in the Security log.', starter: ``, setup: '@ps\n@admin', show: 'all',
            hint: '`Get-WinEvent -LogName System -MaxEvents 3`, then `-FilterHashtable @{LogName=\'System\'; Level=1}`, then `-FilterHashtable @{LogName=\'Security\'; Id=4740}`.',
            sol: 'Get-WinEvent -LogName System -MaxEvents 3\nGet-WinEvent -FilterHashtable @{LogName=\'System\'; Level=1}\nGet-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740}' }
        ]
      },
      {
        id: 'it11l3', title: 'Build: the PC that restarts at night', blurb: 'Three stages: what the log says, which task, and stopping it', build: true,
        steps: [
          { t: 'learn', h: 'Lost work, every morning',
            md: 'Sam: “I left a spreadsheet open last night, and this morning the PC had restarted and it was gone. It’s happened before.” Windows’ own record says the PC last started at three in the morning.\n\nFind out why from the System log, find what did it, and stop it, without losing anything Sam needs. Three stages, in Sam’s own PowerShell, and your commands carry over.',
            setup: '@ps\n@overnight', code: 'Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime' },
          { t: 'code', setup: '@ps\n@overnight', show: true, q: 'Stage 1. Find the System log’s restart events, Id 1074, and show their time and whole message.', starter: ``,
            nudge: 'A filter with LogName and Id finds them. A list shows the message whole.',
            hint: '`$e = Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=1074}`, then `$e | Format-List TimeCreated, Message`.',
            sol: IT3_E1 },
          { t: 'code', setup: '@ps\n@overnight', carry: true, show: true, q: 'Stage 2. It was PhotoSyncUpdate.exe. Show the scheduled tasks in the top folder, \\, then when PhotoSync Updater last ran and runs next.',
            starter: IT3_E1 + '\n',
            nudge: '`Get-ScheduledTask` with `-TaskPath`, then the cmdlet that adds the times.',
            hint: '`Get-ScheduledTask -TaskPath \\`, then `Get-ScheduledTaskInfo -TaskName "PhotoSync Updater"`.',
            sol: IT3_E2 },
          { t: 'code', setup: '@ps\n@overnight', carry: true, show: true, q: 'Stage 3. Disable the task, keeping it, so that it shows as Disabled.',
            starter: IT3_E2 + '\n',
            nudge: 'Sam owns this task, so Sam’s own PowerShell may switch it off. Keep it, rather than deleting it.',
            hint: '`Disable-ScheduledTask -TaskName "PhotoSync Updater"`.',
            sol: IT3_E2 + '\nDisable-ScheduledTask -TaskName "PhotoSync Updater"',
            why: 'The log said when and what, and the task said why. PhotoSync still works; it just won’t restart the PC at night. The ticket can suggest updating it by hand, at a time that suits Sam.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'it12', title: 'Updates, restore points and backups',
    lessons: [
      {
        id: 'it12l1', title: 'Updates, drivers and going back', blurb: 'Get-HotFix, restore points, and rolling back',
        steps: [
          { t: 'learn', h: 'Windows Update',
            md: 'Microsoft releases security updates on the second Tuesday of each month, and each one is cumulative: it holds everything that came before, so a PC that missed a month catches up in one go. Once a year comes a feature update, such as 25H2.\n\n`Get-HotFix` lists the updates installed, with their KB numbers and when they went on.',
            setup: '@ps', code: 'Get-HotFix' },
          { t: 'learn', h: 'Newest first',
            md: 'When something broke “since the update”, check what went on, and when. `Sort-Object InstalledOn -Descending` puts the newest first.',
            setup: '@ps', code: 'Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 2' },
          { t: 'choice', q: '“The scanner stopped working on Tuesday.” What do you check first?',
            opts: ['Which updates and drivers were installed, and when', 'Whether the scanner’s cable is long enough to reach', 'How much space is still free on drive C', 'Whether Sam’s password will expire soon'], a: 0,
            why: 'Something changed on Tuesday. The PC’s own record of what was installed is the first evidence to look at.' },
          { t: 'learn', h: 'Going back: an update',
            md: 'If an update really is the cause, Settings, Windows Update, Update history, then Uninstall updates removes it, and Pause updates stops it coming straight back while it’s fixed. Put it in the ticket: a PC without its latest security update is less safe, so the update goes back on as soon as there’s a fix.' },
          { t: 'learn', h: 'Going back: a driver',
            md: 'A driver is the software that runs a piece of hardware. If a new one misbehaves, Device Manager, `devmgmt.msc`, can roll it back: the device’s Properties, the Driver tab, then Roll Back Driver. The button only works if the driver before it is still on the PC.',
            code: 'devmgmt.msc' },
          { t: 'learn', h: 'Restore points',
            md: 'A restore point is a snapshot of Windows’ own files, drivers, settings and installed programs. System Restore, `rstrui`, takes the PC back to one, and leaves personal files alone: documents are neither brought back nor lost.\n\n`Get-ComputerRestorePoint` lists them, in an administrator’s PowerShell. Windows makes some itself, before updates and installations.',
            setup: '@ps\n@admin', code: 'Get-ComputerRestorePoint' },
          { t: 'learn', h: 'Make one first',
            md: '`Checkpoint-Computer -Description` makes a restore point now: do it before installing a driver, or a program that changes Windows. It makes at most one a day this way, and System Protection has to be on for drive C, and on a new PC it’s off until someone switches it on.',
            setup: '@ps\n@admin', code: 'Checkpoint-Computer -Description "Before printer driver"\nGet-ComputerRestorePoint' },
          { t: 'choice', q: 'Sam’s PC goes back to last week’s restore point. What happens to the report Sam saved yesterday?',
            opts: ['It stays, as restore points don’t touch documents', 'It goes back to the version from last week', 'It’s deleted, with everything saved since', 'It’s moved into the Recycle Bin, to be safe'], a: 0,
            why: 'System Restore works on Windows and programs, not personal files. That’s also why it’s no backup: a lost document isn’t in a restore point.' },
          { t: 'blank', q: 'Make a restore point before the driver goes on', code: `Checkpoint-Computer ___ "Before printer driver"`, gaps: ['-Description'],
            opts: ['-Description', '-Name', '-Comment', '-Label'],
            why: 'The description is what System Restore lists, so make it say what was about to change.' },
          { t: 'code', q: 'A new printer driver goes on today. In this administrator’s PowerShell, list the updates newest first, make a restore point called Before printer driver, and list the restore points.', starter: ``, setup: '@ps\n@admin', show: true,
            hint: '`Get-HotFix | Sort-Object InstalledOn -Descending`, then `Checkpoint-Computer -Description "Before printer driver"`, then `Get-ComputerRestorePoint`.',
            sol: `Get-HotFix | Sort-Object InstalledOn -Descending\nCheckpoint-Computer -Description "Before printer driver"\nGet-ComputerRestorePoint` }
        ]
      },
      {
        id: 'it12l2', title: 'Backups, and proving them', blurb: 'robocopy, File History, and a restore you’ve tested',
        steps: [
          { t: 'learn', h: 'A backup nobody has restored',
            md: 'A backup is only as good as the last time someone restored from it. Keep three copies of what matters, on two kinds of storage, with one away from the office: the 3-2-1 rule.\n\nIn this office, each PC’s documents go to the file server’s Backups share, mapped here as drive B.',
            setup: IT3_B, code: 'dir B:\\' },
          { t: 'learn', h: 'Copying it all: robocopy',
            md: '`robocopy`, a source folder and a destination copies the files. `/e` takes every folder inside too, empty ones included, and makes the destination if it isn’t there. The table at the end is the part to read: Copied, Skipped and FAILED.',
            setup: IT3_B, code: 'robocopy Documents B:\\OFFICE-PC14\\Documents /e' },
          { t: 'learn', h: 'Only what changed',
            md: 'Run it again, and robocopy copies only what it needs to: files that haven’t changed are Skipped. Change a file, and just that one is copied, as Newer. That keeps the backup quick, every night.',
            setup: IT3_B + '\nrobocopy C:\\Users\\Sam\\Documents B:\\OFFICE-PC14\\Documents /e', code: 'echo Printer: new driver >> Documents\\notes.txt\nrobocopy Documents B:\\OFFICE-PC14\\Documents /e' },
          { t: 'learn', h: 'Mirroring deletes', oops: true,
            md: '`/mir` makes the destination the same as the source, and that includes deleting. A file deleted from Documents by mistake is deleted from the backup at the next run, listed as `*EXTRA File`. `/l` lists what robocopy would do, and changes nothing: run it first.',
            setup: IT3_B + '\nrobocopy C:\\Users\\Sam\\Documents B:\\OFFICE-PC14\\Documents /e\ndel C:\\Users\\Sam\\Documents\\budget.xlsx', code: 'robocopy Documents B:\\OFFICE-PC14\\Documents /mir /l' },
          { t: 'choice', q: 'Why run robocopy `/mir` with `/l` the first time?',
            opts: ['It lists what would be copied and deleted, and changes nothing', 'It makes the copy quicker, by leaving the list of files out', 'It locks the backup, so that nothing in it can be deleted', 'It copies the files that have changed, and nothing else'], a: 0,
            why: '`/l` is a rehearsal. If the list shows files about to be deleted from the backup that should stay, you’ve lost nothing.' },
          { t: 'learn', h: 'File History',
            md: 'Windows has its own backup for personal files: File History, in Control Panel. Once it’s on, with a drive or a network folder to use, it copies the libraries, the Desktop and other folders every hour, and keeps earlier versions, so a file can be brought back as it was on Tuesday.\n\nWindows 11’s Windows Backup app saves to OneDrive instead.' },
          { t: 'learn', h: 'Proving it: a hash',
            md: 'To prove a backup, restore a file to a different folder, never over the original, and compare the two. `Get-FileHash` gives a file’s fingerprint, worked out from every byte: two files with the same hash hold the same bytes.',
            setup: '@ps\n' + IT3_B + '\nrobocopy C:\\Users\\Sam\\Documents B:\\OFFICE-PC14\\Documents /e', code: 'mkdir C:\\Restore-test\nCopy-Item B:\\OFFICE-PC14\\Documents\\notes.txt C:\\Restore-test\nGet-FileHash Documents\\notes.txt, C:\\Restore-test\\notes.txt' },
          { t: 'blank', q: 'Copy every folder inside, empty ones too, and delete nothing', code: `robocopy Documents B:\\OFFICE-PC14\\Documents ___`, gaps: ['/e'],
            opts: ['/e', '/mir', '/l', '/s'],
            why: '`/s` leaves out empty folders, `/mir` deletes as well, and `/l` copies nothing at all.' },
          { t: 'code', q: 'In PowerShell, back up Sam’s Documents to B:\\OFFICE-PC14\\Documents with robocopy. Restore notes.txt from the backup into a new folder, C:\\Restore-test. Put the two files’ hashes in $a and $b, and show whether they’re the same with -eq.', starter: ``, setup: '@ps\n' + IT3_B, show: true,
            hint: '`robocopy Documents B:\\OFFICE-PC14\\Documents /e`, `mkdir C:\\Restore-test`, `Copy-Item B:\\OFFICE-PC14\\Documents\\notes.txt C:\\Restore-test`, `$a = Get-FileHash Documents\\notes.txt`, `$b = Get-FileHash C:\\Restore-test\\notes.txt`, then `$a.Hash -eq $b.Hash`.',
            sol: 'robocopy Documents B:\\OFFICE-PC14\\Documents /e\nmkdir C:\\Restore-test\nCopy-Item B:\\OFFICE-PC14\\Documents\\notes.txt C:\\Restore-test\n$a = Get-FileHash Documents\\notes.txt\n$b = Get-FileHash C:\\Restore-test\\notes.txt\n$a.Hash -eq $b.Hash' }
        ]
      },
      {
        id: 'it12l3', title: 'Build: before the new printer driver', blurb: 'Three stages: a backup, a restore point, and the proof', build: true,
        steps: [
          { t: 'learn', h: 'Ready for a change',
            md: 'Tomorrow the office gets a new printer, and Sam’s PC needs its driver. Before anything changes, make sure that Sam’s documents and Windows itself can both be brought back, and prove the first.\n\nThree stages, in an administrator’s PowerShell, with the Backups share mapped as B. Your commands carry over.',
            setup: '@ps\n@admin\n' + IT3_B, code: 'Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1' },
          { t: 'code', setup: '@ps\n@admin\n' + IT3_B, q: 'Stage 1. Back up Sam’s Documents, C:\\Users\\Sam\\Documents, to B:\\OFFICE-PC14\\Documents with robocopy, every folder inside included.', starter: ``,
            nudge: 'You’re in C:\\WINDOWS\\system32, so give the source in full. `/e` takes every folder inside.',
            hint: '`' + IT3_K1 + '`.',
            sol: IT3_K1 },
          { t: 'code', setup: '@ps\n@admin\n' + IT3_B, carry: true, show: true, q: 'Stage 2. Make a restore point called Before printer driver, and list the restore points.',
            starter: IT3_K1 + '\n',
            nudge: 'One cmdlet makes a restore point, with a description, and another lists them.',
            hint: '`Checkpoint-Computer -Description "Before printer driver"`, then `Get-ComputerRestorePoint`.',
            sol: IT3_K2 },
          { t: 'code', setup: '@ps\n@admin\n' + IT3_B, carry: true, show: true, q: 'Stage 3. Prove the backup: copy budget.xlsx from it into a new folder, C:\\Restore-test. Put the hashes of the original and the copy in $a and $b, and show whether they’re the same.',
            starter: IT3_K2 + '\n',
            nudge: 'Restore to a folder of its own, never over the original. Then `Get-FileHash` each file and compare the Hash properties with `-eq`.',
            hint: '`mkdir C:\\Restore-test`, `Copy-Item B:\\OFFICE-PC14\\Documents\\budget.xlsx C:\\Restore-test`, `$a = Get-FileHash C:\\Users\\Sam\\Documents\\budget.xlsx`, `$b = Get-FileHash C:\\Restore-test\\budget.xlsx`, then `$a.Hash -eq $b.Hash`.',
            sol: IT3_K2 + '\nmkdir C:\\Restore-test\nCopy-Item B:\\OFFICE-PC14\\Documents\\budget.xlsx C:\\Restore-test\n$a = Get-FileHash C:\\Users\\Sam\\Documents\\budget.xlsx\n$b = Get-FileHash C:\\Restore-test\\budget.xlsx\n$a.Hash -eq $b.Hash',
            why: 'That completes Level 3. Documents backed up and proved, Windows ready to be rolled back, and the printer driver can go on. Permissions, the registry, policy, tasks, logs and backups are the everyday ground of looking after Windows; Level 4 is about keeping it safe.' }
        ]
      }
    ]
  }
);
