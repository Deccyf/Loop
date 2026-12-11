// Tests for Level 3 of the practice Windows PC (sim-win.js): permissions, groups and shares, the registry and Group Policy,
// scheduled tasks and event logs, updates, restore points and backups:  node t_it3.js
const W = require('./sim-win.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 700) + '\n  want: ' + want); } };
const run = (code, setup, live) => W.run(code, { setup: setup || '', live: !!live });
const last = (code, setup) => { const r = run(code, setup); return r.outs[r.outs.length - 1]; };
const tidy = s => String(s).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, '');
const chk = (s, code) => W.check(s, code);
const RUN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', POL = 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\PowerShell', B = '@map B \\\\files\\Backups';

// icacls: reading a list
t('a profile folder inherits from the profile', last('icacls Documents'), 'Documents NT AUTHORITY\\SYSTEM:(I)(OI)(CI)(F)\n          BUILTIN\\Administrators:(I)(OI)(CI)(F)\n          OFFICE-PC14\\Sam:(I)(OI)(CI)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files');
t('the name is shown as typed', last('icacls documents'), /^documents NT AUTHORITY/);
t('a file inherits without OI and CI', last('icacls Documents\\notes.txt'), /^Documents\\notes\.txt NT AUTHORITY\\SYSTEM:\(I\)\(F\)\n {20}BUILTIN\\Administrators:\(I\)\(F\)/);
t('the top of C', last('icacls C:\\'), /^C:\\ BUILTIN\\Administrators:\(OI\)\(CI\)\(F\)[\s\S]*NT AUTHORITY\\Authenticated Users:\(OI\)\(CI\)\(IO\)\(M\)\n {4}NT AUTHORITY\\Authenticated Users:\(AD\)\n {4}Mandatory Label\\High Mandatory Level:\(OI\)\(NP\)\(IO\)\(NW\)/);
t('a new folder at the top of C', tidy(last('mkdir C:\\Reports\nicacls C:\\Reports', '@admin')), 'C:\\Reports BUILTIN\\Administrators:(I)(OI)(CI)(F)\n           NT AUTHORITY\\SYSTEM:(I)(OI)(CI)(F)\n           BUILTIN\\Users:(I)(OI)(CI)(RX)\n           NT AUTHORITY\\Authenticated Users:(I)(M)\n           NT AUTHORITY\\Authenticated Users:(I)(OI)(CI)(IO)(M)\n\nSuccessfully processed 1 files; Failed processing 0 files');
t('a folder two down still splits the generic entry', last('mkdir C:\\Reports\\Old\nicacls C:\\Reports\\Old', '@admin'), /Authenticated Users:\(I\)\(M\)\n.*Authenticated Users:\(I\)\(OI\)\(CI\)\(IO\)\(M\)/);
t('Jo’s folder is refused to Sam', last('icacls C:\\Users\\Jo'), 'C:\\Users\\Jo: Access is denied.\nSuccessfully processed 0 files; Failed processing 1 files');
t('and its error is the error', run('icacls C:\\Users\\Jo').err, /Access is denied\.$/);
t('an administrator may read it', last('icacls C:\\Users\\Jo', '@admin'), /OFFICE-PC14\\Jo:\(OI\)\(CI\)\(F\)/);
t('a missing folder', last('icacls C:\\Nope'), 'C:\\Nope: The system cannot find the file specified.\nSuccessfully processed 0 files; Failed processing 1 files');
t('Windows’ own folders are a note', last('icacls C:\\Windows'), /^\(The practice PC doesn’t keep the permissions of Windows’ own folders/);
t('icacls alone shows its help', last('icacls'), /^ICACLS name \/save aclfile/);
t('icacls /? too', last('icacls /?'), /^ICACLS name \/save aclfile/);

// icacls: changing a list
const REP = '@admin\nmkdir C:\\Reports\nnet localgroup Accounts /add\nnet localgroup Accounts Jo /add';
t('grant', last('icacls C:\\Reports /grant Accounts:(OI)(CI)M', REP), 'processed file: C:\\Reports\nSuccessfully processed 1 files; Failed processing 0 files');
t('a granted entry comes first, with no (I)', last('icacls C:\\Reports /grant Accounts:(OI)(CI)M\nicacls C:\\Reports', REP), /^C:\\Reports OFFICE-PC14\\Accounts:\(OI\)\(CI\)\(M\)\n {11}BUILTIN\\Administrators:\(I\)/);
t('the letters may be in brackets', last('icacls C:\\Reports /grant Accounts:(OI)(CI)(M)\nicacls C:\\Reports', REP), /Accounts:\(OI\)\(CI\)\(M\)/);
t('granting more widens the same entry', last('icacls C:\\Reports /grant Accounts:(OI)(CI)RX\nicacls C:\\Reports /grant Accounts:(OI)(CI)M\nicacls C:\\Reports', REP).match(/Accounts/g).length, 1);
t('an unknown name', last('icacls C:\\Reports /grant Acounts:(OI)(CI)M', REP), 'Acounts: No mapping between account names and security IDs was done.\nSuccessfully processed 0 files; Failed processing 1 files');
t('a bad permission', last('icacls C:\\Reports /grant Accounts:(OI)(CI)Q', REP), 'Invalid parameter "Accounts:(OI)(CI)Q"');
t('remove leaves inherited entries', last('icacls C:\\Reports /remove Users\nicacls C:\\Reports', REP), /BUILTIN\\Users:\(I\)\(OI\)\(CI\)\(RX\)/);
t('inheritance:d keeps a copy', tidy(last('icacls C:\\Reports /inheritance:d\nicacls C:\\Reports', REP)), 'C:\\Reports BUILTIN\\Administrators:(OI)(CI)(F)\n           NT AUTHORITY\\SYSTEM:(OI)(CI)(F)\n           BUILTIN\\Users:(OI)(CI)(RX)\n           NT AUTHORITY\\Authenticated Users:(M)\n           NT AUTHORITY\\Authenticated Users:(OI)(CI)(IO)(M)\n\nSuccessfully processed 1 files; Failed processing 0 files');
t('then remove works, a name with a space in quotes', last('icacls C:\\Reports /inheritance:d\nicacls C:\\Reports /remove Users\nicacls C:\\Reports /remove "Authenticated Users"\nicacls C:\\Reports', REP), /^C:\\Reports BUILTIN\\Administrators:\(OI\)\(CI\)\(F\)\n {11}NT AUTHORITY\\SYSTEM:\(OI\)\(CI\)\(F\)\n\nSuccessfully/);
t('inheritance:r keeps only its own', last('icacls C:\\Reports /grant Accounts:(OI)(CI)M\nicacls C:\\Reports /inheritance:r\nicacls C:\\Reports', REP), /^C:\\Reports OFFICE-PC14\\Accounts:\(OI\)\(CI\)\(M\)\n\nSuccessfully/);
t('inheritance:e takes them again', last('icacls C:\\Reports /inheritance:d\nicacls C:\\Reports /remove Users\nicacls C:\\Reports /inheritance:e\nicacls C:\\Reports', REP), /BUILTIN\\Users:\(I\)\(OI\)\(CI\)\(RX\)/);
t('reset puts the inherited list back', last('icacls C:\\Reports /grant Accounts:(OI)(CI)M\nicacls C:\\Reports /reset\nicacls C:\\Reports', REP), /^C:\\Reports BUILTIN\\Administrators:\(I\)/);
t('an everyday account can’t change an administrator’s folder', last('icacls C:\\X /grant Jo:(OI)(CI)M', 'mkdir C:\\X'), 'C:\\X: Access is denied.\nSuccessfully processed 0 files; Failed processing 1 files');
t('Sam may change a folder in Sam’s own profile', last('mkdir Private\nicacls Private /grant Jo:(OI)(CI)R'), /^processed file: Private/);
t('nobody changes Windows’ own', last('icacls C:\\Windows /grant Jo:F', '@admin'), 'C:\\Windows: Access is denied.\nSuccessfully processed 0 files; Failed processing 1 files');
t('deny is left out', last('icacls C:\\Reports /deny Jo:W', REP), /practice PC doesn’t have that command/);

// a folder's list is obeyed once it has been changed
const LOCK = '@admin\nmkdir C:\\Finance\necho payroll > C:\\Finance\\pay.txt\nicacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove Users\nicacls C:\\Finance /remove "Authenticated Users"\nnet localgroup Accounts /add\nnet localgroup Accounts Jo /add\nicacls C:\\Finance /grant Accounts:(OI)(CI)M';
t('Sam is kept out of a locked-down folder', last('dir C:\\Finance', LOCK.replace('@admin\n', '')), /Access is denied\./);
t('and can’t write there', last('echo x > C:\\Finance\\mine.txt', LOCK.replace('@admin\n', '')), 'Access is denied.');
t('an administrator still can', last('dir /b C:\\Finance', LOCK + '\n@admin'), 'pay.txt');
t('Sam can still read a folder nobody changed', last('mkdir C:\\Open\ndir /b C:\\Open'), /File Not Found|^$/);
t('a copy takes the list of where it goes', last('copy C:\\Finance\\pay.txt C:\\Users\\ITAdmin\nicacls C:\\Users\\ITAdmin\\pay.txt', LOCK + '\n@admin'), /OFFICE-PC14\\ITAdmin:\(I\)\(F\)/);

// local groups of your own
t('make a group', last('net localgroup Accounts /add', '@admin'), 'The command completed successfully.');
t('it needs an administrator', last('net localgroup Accounts /add'), 'System error 5 has occurred.\n\nAccess is denied.');
t('a group that exists', last('net localgroup Accounts /add\nnet localgroup Accounts /add', '@admin'), 'The command completed successfully.');
t('members, in order', tidy(last('net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts Alex /add\nnet localgroup Accounts', '@admin\n@user Alex')), 'Alias name     Accounts\nComment\n\nMembers\n\n' + '-'.repeat(79) + '\nAlex\nJo\nThe command completed successfully.');
t('twice is an error', last('net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts Jo /add', '@admin'), 'System error 1378 has occurred.\n\nThe specified account name is already a member of the group.');
t('someone who isn’t there', last('net localgroup Accounts /add\nnet localgroup Accounts Kim /add', '@admin'), /There is no such global user or group: Kim\./);
t('the group is in the list of groups', last('net localgroup Accounts /add\nnet localgroup', '@admin'), /\*Accounts\n\*Administrators/);
t('and in net user', last('net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet user Jo', '@admin'), /Local Group Memberships {6}\*Accounts {13}\*Users/);
t('a group taken away', last('net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts /delete\nnet user Jo', '@admin'), /Local Group Memberships {6}\*Users\n/);
t('Windows’ own groups as before', last('net localgroup Nope'), /The specified local group does not exist\./);

// shares
t('the shares Windows keeps', last('net share'), '\nShare name   Resource                        Remark\n\n' + '-'.repeat(79) + '\nC$           C:\\                             Default share\nIPC$                                         Remote IPC\nADMIN$       C:\\WINDOWS                      Remote Admin\nThe command completed successfully.');
t('share a folder', last('net share Reports=C:\\Reports /grant:Accounts,CHANGE', REP), 'Reports was shared successfully.');
t('its details', tidy(last('net share Reports=C:\\Reports /grant:Accounts,CHANGE\nnet share Reports', REP)), 'Share name        Reports\nPath              C:\\Reports\nRemark\nMaximum users     No limit\nUsers\nCaching           Manual caching of documents\nPermission        OFFICE-PC14\\Accounts, CHANGE\n\nThe command completed successfully.');
t('Everyone may read, unless it says otherwise', last('net share Reports=C:\\Reports\nnet share Reports', REP), /Permission {8}Everyone, READ/);
t('two grants', last('net share Reports=C:\\Reports /grant:Accounts,CHANGE /grant:Administrators,FULL\nnet share Reports', REP), /Permission {8}OFFICE-PC14\\Accounts, CHANGE\n {18}BUILTIN\\Administrators, FULL/);
t('listed with the rest', last('net share Reports=C:\\Reports\nnet share', REP), /ADMIN\$ {7}C:\\WINDOWS {22}Remote Admin\nReports {6}C:\\Reports/);
t('sharing needs an administrator', last('net share Reports=C:\\Reports'), /System error 5 has occurred/);
t('a share removed', last('net share Reports=C:\\Reports\nnet share Reports /delete', REP), 'Reports was deleted successfully.');
t('a share that isn’t there', last('net share Nope'), /This shared resource does not exist\./);

// the registry
t('one value', last('reg query "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion" /v DisplayVersion'), '\nHKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\n    DisplayVersion    REG_SZ    25H2\n');
t('ProductName still says Windows 10', last('reg query "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion" /v ProductName'), /ProductName    REG_SZ    Windows 10 Pro/);
t('a DWORD in hex', last('reg query "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion" /v UBR'), /UBR    REG_DWORD    0x1dc7/);
t('a whole key', last('reg query ' + RUN), '\nHKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\n    OneDrive    REG_SZ    "C:\\Users\\Sam\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe" /background\n    PhotoSync    REG_SZ    "C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSync.exe" --tray\n');
t('HKCU is ITAdmin’s in an administrator’s prompt', last('reg query ' + RUN, '@admin'), /OneDrive.*ITAdmin[^\n]*\n$/);
t('the long names work', last('reg query HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run /v OneDrive'), /OneDrive    REG_SZ/);
t('a value that isn’t there', last('reg query ' + RUN + ' /v Nope'), 'ERROR: The system was unable to find the specified registry key or value.');
t('a key that isn’t there', last('reg query HKLM\\SOFTWARE\\Nope'), 'ERROR: The system was unable to find the specified registry key or value.');
t('a hive that isn’t one', last('reg query HKXX\\Software'), 'ERROR: Invalid key name.\nType "REG QUERY /?" for usage.');
t('reg alone', last('reg'), 'ERROR: Invalid syntax.\nType "REG /?" for usage.');
t('a key above lists the keys below', last('reg query HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows', '@gpo AllSigned'), /^\nHKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\Windows\\PowerShell\n\n\(The practice PC’s registry/);
t('export', last('reg export ' + RUN + ' run.reg'), 'The operation completed successfully.');
t('the .reg file', last('reg export ' + RUN + ' run.reg\ntype run.reg'), 'Windows Registry Editor Version 5.00\n\n[HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run]\n"OneDrive"="\\"C:\\\\Users\\\\Sam\\\\AppData\\\\Local\\\\Microsoft\\\\OneDrive\\\\OneDrive.exe\\" /background"\n"PhotoSync"="\\"C:\\\\Users\\\\Sam\\\\AppData\\\\Local\\\\PhotoSync\\\\PhotoSync.exe\\" --tray"\n');
t('an expandable string is saved as hex(2)', last('reg export HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run m.reg\ntype m.reg'), /"SecurityHealth"=hex\(2\):25,00,77,00,69,00/);
t('export asks before overwriting', last('reg export ' + RUN + ' run.reg\nreg export ' + RUN + ' run.reg'), /^File run\.reg already exists\. Overwrite \(Yes\/No\)\?/);
t('delete asks', last('reg delete ' + RUN + ' /v PhotoSync'), 'Delete the registry value PhotoSync (Yes/No)?');
t('and deletes on yes', last('reg delete ' + RUN + ' /v PhotoSync\ny\nreg query ' + RUN), /OneDrive[^\n]*\n$/);
t('no keeps it', last('reg delete ' + RUN + ' /v PhotoSync\nn\nreg query ' + RUN), /PhotoSync/);
t('import puts it back', last('reg export ' + RUN + ' run.reg\nreg delete ' + RUN + ' /v PhotoSync /f\nreg import run.reg\nreg query ' + RUN), /PhotoSync    REG_SZ/);
t('HKLM needs an administrator to change', last('reg delete HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run /v SecurityHealth /f'), 'ERROR: Access is denied.');
t('reg add', last('reg add ' + RUN + ' /v Notes /d notepad.exe\nreg query ' + RUN + ' /v Notes'), /Notes    REG_SZ    notepad\.exe/);
t('reg in PowerShell', last('reg query ' + RUN + ' /v OneDrive', '@ps'), /OneDrive    REG_SZ/);
t('Get-ItemProperty', last('Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', '@ps'), /^\n\nOneDrive     : "C:\\Users\\Sam[^\n]*\nPhotoSync    : [^\n]*\nPSPath       : Microsoft\.PowerShell\.Core\\Registry::HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\nPSParentPath : [^\n]*\nPSChildName  : Run\nPSDrive      : HKCU\nPSProvider   : Microsoft\.PowerShell\.Core\\Registry/);
t('Get-ItemProperty -Name', last('Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run -Name PhotoSync', '@ps'), /^\n\nPhotoSync    : /);
t('Remove-ItemProperty', last('Remove-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run -Name PhotoSync\nreg query ' + RUN, '@ps').indexOf('PhotoSync'), -1);

// Group Policy
t('MachinePolicy from Group Policy', last('Get-ExecutionPolicy -List', '@ps\n@gpo AllSigned'), /MachinePolicy       AllSigned/);
t('it is the policy in force', last('Get-ExecutionPolicy', '@ps\n@gpo AllSigned'), /AllSigned/);
t('setting your own says it’s overridden', last('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser\nY', '@ps\n@gpo AllSigned'), /^Set-ExecutionPolicy : Windows PowerShell updated your execution policy successfully, but the setting is overridden by a\npolicy defined at a more specific scope\.  Due to the override[\s\S]*ExecutionPolicyOverride,Microsoft\.PowerShell\.Commands\.SetExecutionPolicyCommand/);
t('a script stays refused', last('Set-Content a.ps1 "Write-Host hi"\n.\\a.ps1', '@ps\n@gpo AllSigned'), /is not digitally signed/);
t('without the policy, as before', last('Get-ExecutionPolicy -List', '@ps'), /MachinePolicy       Undefined/);
t('the policy’s key', last('reg query ' + POL, '@gpo AllSigned'), '\nHKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\Windows\\PowerShell\n    EnableScripts    REG_DWORD    0x1\n    ExecutionPolicy    REG_SZ    AllSigned\n');
t('no policy, no key', last('reg query ' + POL), /unable to find/);
t('deleting it by hand lifts it', last('reg delete ' + POL + ' /v ExecutionPolicy /f\npowershell\nGet-ExecutionPolicy', '@admin\n@gpo AllSigned'), /Restricted/);
t('gpupdate puts it back', last('reg delete ' + POL + ' /v ExecutionPolicy /f\ngpupdate /force\nreg query ' + POL, '@admin\n@gpo AllSigned'), /ExecutionPolicy    REG_SZ    AllSigned/);
t('gpupdate', last('gpupdate /force'), 'Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.\n');
t('gpresult /r as an administrator', last('gpresult /r', '@admin\n@gpo AllSigned'), /RSOP data for OFFICE-PC14\\ITAdmin on OFFICE-PC14 : Logging Mode[\s\S]*COMPUTER SETTINGS\n-{18}\n[\s\S]*Applied Group Policy Objects\n {4}-{29}\n {8}Local Group Policy\n[\s\S]*USER SETTINGS\n-{14}/);
t('the computer’s part needs an administrator', last('gpresult /r', '@gpo AllSigned').indexOf('COMPUTER SETTINGS'), -1);
t('and gpresult says so', last('gpresult /r'), /The computer’s part needs an administrator’s Command Prompt\.\)$/);
t('no local policy: filtered out', last('gpresult /r', '@admin'), /Applied Group Policy Objects\n {4}-{29}\n {8}N\/A\n\n {4}The following GPOs were not applied because they were filtered out/);
t('gpresult needs /r here', last('gpresult'), /^GPRESULT \[\/S system/);

// scheduled tasks
t('schtasks alone lists them', last('schtasks'), /^\nFolder: \\\nTaskName {33}Next Run Time {10}Status\n={40} ={22} ={15}\nPhotoSync Updater {24}10\/12\/2026 03:00:00    Ready\n\nFolder: \\Microsoft\\Windows\\Defrag/);
t('one task', last('schtasks /query /tn "PhotoSync Updater"'), '\nFolder: \\\nTaskName                                 Next Run Time          Status\n======================================== ====================== ===============\nPhotoSync Updater                        10/12/2026 03:00:00    Ready');
t('in full', last('schtasks /query /tn "PhotoSync Updater" /v /fo list'), /\nTask To Run: {26}C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSyncUpdate\.exe \/silent \/restart\n[\s\S]*Stop Task If Runs X Hours and X Mins: 72:00:00\n/);
t('a list without /v', last('schtasks /query /tn "PhotoSync Updater" /fo list'), '\nFolder: \\\nHostName:      OFFICE-PC14\nTaskName:      \\PhotoSync Updater\nNext Run Time: 10/12/2026 03:00:00\nStatus:        Ready\nLogon Mode:    Interactive only');
t('a task that isn’t there', last('schtasks /query /tn Nope'), 'ERROR: The system cannot find the file specified.');
t('its tip', W.friendly(run('schtasks /query /tn Nope').err).tip, /No scheduled task has that name/);
t('disable', last('schtasks /change /tn "PhotoSync Updater" /disable'), 'SUCCESS: The parameters of scheduled task "PhotoSync Updater" have been changed.');
t('disabled: no next run', last('schtasks /change /tn "PhotoSync Updater" /disable\nschtasks /query /tn "PhotoSync Updater"'), /PhotoSync Updater {24}N\/A {20}Disabled/);
t('Windows’ tasks need an administrator', last('schtasks /change /tn \\Microsoft\\Windows\\Defrag\\ScheduledDefrag /disable'), 'ERROR: Access is denied.');
t('create', last('schtasks /create /tn "Evening backup" /tr C:\\Scripts\\backup.cmd /sc daily /st 17:30'), 'SUCCESS: The scheduled task "Evening backup" has successfully been created.');
t('a new task runs next at its time', last('schtasks /create /tn "Evening backup" /tr C:\\Scripts\\backup.cmd /sc daily /st 08:00\nschtasks /query /tn "Evening backup"'), /10\/12\/2026 08:00:00/);
t('create without /sc', last('schtasks /create /tn X /tr notepad.exe'), 'ERROR: Invalid syntax. Mandatory option \'sc\' is missing.\nType "SCHTASKS /CREATE /?" for usage.');
t('SYSTEM needs an administrator', last('schtasks /create /tn X /tr notepad.exe /sc daily /st 10:00 /ru SYSTEM'), 'ERROR: Access is denied.');
t('delete asks', last('schtasks /delete /tn "PhotoSync Updater"'), 'WARNING: Are you sure you want to remove the task "PhotoSync Updater" (Y/N)? ');
t('running the updater restarts the PC', last('schtasks /run /tn "PhotoSync Updater"'), /^SUCCESS: Attempted to run the scheduled task "PhotoSync Updater"\.\n\(The PC restarts/);
t('Get-ScheduledTask table', last('Get-ScheduledTask -TaskPath \\', '@ps'), '\nTaskPath                                       TaskName                          State\n--------                                       --------                          -----\n\\                                              PhotoSync Updater                 Ready\n\n');
t('Get-ScheduledTask, every task, with a note', last('Get-ScheduledTask', '@ps'), /Scheduled Start +Ready\n\n\n\(The practice PC lists a few tasks/);
t('a task that isn’t there, in PowerShell', last('Get-ScheduledTask -TaskName Nope', '@ps'), /^Get-ScheduledTask : No MSFT_ScheduledTask objects found with property 'TaskName' equal to 'Nope'\.  Verify the value of\nthe property and retry\./);
t('Get-ScheduledTaskInfo', tidy(last('Get-ScheduledTaskInfo -TaskName "PhotoSync Updater"', '@ps')), 'LastRunTime        : 09/12/2026 03:00:01\nLastTaskResult     : 0\nNextRunTime        : 10/12/2026 03:00:00\nNumberOfMissedRuns : 0\nTaskName           : PhotoSync Updater\nTaskPath           : \\\nPSComputerName     :');
t('piped', tidy(last('Get-ScheduledTask -TaskName "PhotoSync Updater" | Get-ScheduledTaskInfo', '@ps')), /^LastRunTime/);
t('its action', last('(Get-ScheduledTask -TaskName "PhotoSync Updater").Actions', '@ps'), /Arguments        : \/silent \/restart\nExecute          : C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSyncUpdate\.exe/);
t('Disable-ScheduledTask returns the task', last('Disable-ScheduledTask -TaskName "PhotoSync Updater"', '@ps'), /PhotoSync Updater {17}Disabled/);
t('Where-Object on State', tidy(last('Disable-ScheduledTask -TaskName "PhotoSync Updater" | Out-Null\nGet-ScheduledTask | Where-Object State -eq Disabled | Select-Object -ExpandProperty TaskName', '@ps')), /PhotoSync Updater/);
t('Get-Command finds them', last('Get-Command -Noun ScheduledTask', '@ps'), /Function {8}Disable-ScheduledTask +1\.0\.0\.0 {4}ScheduledTasks/);

// event logs
t('the newest System events, grouped by provider', last('Get-WinEvent -LogName System -MaxEvents 2', '@ps'), '\n   ProviderName: Service Control Manager\n\nTimeCreated                      Id LevelDisplayName Message\n-----------                      -- ---------------- -------\n09/12/2026 08:59:41            7036 Information      The Windows Update service entered the running state.\n\n   ProviderName: Microsoft-Windows-WindowsUpdateClient\n\nTimeCreated                      Id LevelDisplayName Message\n-----------                      -- ---------------- -------\n08/12/2026 14:22:07              19 Information      Installation Successful: Windows successfully installed the fol...\n\n');
t('a long message is cut at the window’s edge', last('Get-WinEvent -LogName System -MaxEvents 2', '@ps').split('\n').every(l => l.length <= 119), true);
t('by level', last('Get-WinEvent -FilterHashtable @{LogName=\'System\'; Level=1}', '@ps'), /Microsoft-Windows-Kernel-Power[\s\S]*\n02\/12\/2026 11:52:30 {14}41 Critical {9}The system has rebooted/);
t('by Id', last('Get-WinEvent -FilterHashtable @{LogName="System"; Id=6008}', '@ps'), /6008 Error {12}The previous system shutdown at 11:47:03 on 02\/12\/2026 was unex\.\.\./);
t('nothing matches', last('Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=9999}', '@ps'), /^Get-WinEvent : No events were found that match the specified selection criteria\.\nAt line:1 char:1[\s\S]*NoMatchingEventsFound,Microsoft\.PowerShell\.Commands\.GetWinEventCommand/);
t('a log that isn’t there', last('Get-WinEvent -LogName Sytem', '@ps'), /There is not an event log on the localhost computer that matches "Sytem"\./);
t('the Security log needs an administrator', last('Get-WinEvent -LogName Security -MaxEvents 1', '@ps'), /^Get-WinEvent : Attempted to perform an unauthorized operation\./);
t('its tip', W.friendly(run('Get-WinEvent -LogName Security', '@ps').err).tip, /Run as administrator/);
t('ten failed sign-ins for Jo', last('(Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4625}).Count', '@ps\n@admin'), '10');
t('a multi-line message, cut at its first line', last('Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740}', '@ps\n@admin'), /4740 Information      A user account was locked out\.\.\.\.\n/);
t('Format-List folds a long message between words', last('Get-WinEvent -FilterHashtable @{LogName=\'System\'; Id=1074} | Format-List TimeCreated, Message', '@ps\n@overnight'), /Message     : The process C:\\Users\\Sam\\AppData\\Local\\PhotoSync\\PhotoSyncUpdate\.exe \(OFFICE-PC14\) has initiated the\n {14}restart of computer[\s\S]*\n {15}Reason Code: 0x0\n/);
t('the overnight restart, and the boot time', last('Get-CimInstance Win32_OperatingSystem | Select-Object LastBootUpTime', '@ps\n@overnight'), /09 December 2026 03:01:02|09\/12\/2026 03:01:02/);
t('Format-List alone', tidy(last('Get-WinEvent -LogName System -MaxEvents 1 | Format-List', '@ps')), 'TimeCreated  : 09/12/2026 08:59:41\nProviderName : Service Control Manager\nId           : 7036\nMessage      : The Windows Update service entered the running state.');
t('a whole log has a note', last('Get-WinEvent -LogName System', '@ps'), /\(The practice PC keeps only a few events in each log/);
t('-ListLog', last('Get-WinEvent -ListLog System', '@ps'), /LogMode   MaximumSizeInBytes RecordCount LogName\n-------   ------------------ ----------- -------\nCircular            20971520           5 System/);

// updates and restore points
t('Get-HotFix', last('Get-HotFix', '@ps'), /^\nSource        Description      HotFixID      InstalledBy          InstalledOn\n------        -----------      --------      -----------          -----------\nOFFICE-PC14   Update           KB5054979     NT AUTHORITY\\SYSTEM  14\/03\/2025 00:00:00\n/);
t('newest first', tidy(last('Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1 -ExpandProperty HotFixID', '@ps')), 'KB5072033');
t('a hotfix that isn’t there', last('Get-HotFix -Id KB1', '@ps'), /Cannot find the requested hotfix on the 'localhost' computer/);
t('restore points', last('Get-ComputerRestorePoint', '@ps\n@admin'), '\nCreationTime           Description                    SequenceNumber    EventType         RestorePointType\n------------           -----------                    --------------    ---------         ----------------\n18/11/2026 03:12:41    Windows Update                 11                BEGIN_SYSTEM_C... 17\n07/12/2026 16:04:58    Installed PhotoSync            12                BEGIN_SYSTEM_C... APPLICATION_INSTALL\n\n');
t('they need an administrator', last('Get-ComputerRestorePoint', '@ps'), /^Get-ComputerRestorePoint : Access denied/);
t('make one', last('Checkpoint-Computer -Description "Before printer driver"\nGet-ComputerRestorePoint', '@ps\n@admin'), /09\/12\/2026 09:14:31    Before printer driver          13                BEGIN_SYSTEM_C\.\.\. APPLICATION_INSTALL/);
t('one a day', last('Checkpoint-Computer -Description "a"\nCheckpoint-Computer -Description "b"', '@ps\n@admin'), 'WARNING: A new system restore point cannot be created because one has already been created within the past 24 hours. Please try again later.');
t('a driver’s restore point', last('Checkpoint-Computer -Description "d" -RestorePointType DEVICE_DRIVER_INSTALL\nGet-ComputerRestorePoint -RestorePoint 13', '@ps\n@admin'), /DEVICE_DRIVER_INSTALL/);
t('Restore-Computer is a note', last('Restore-Computer', '@ps\n@admin'), /^\(The practice PC can’t go back to a restore point/);
t('rstrui is a window', last('rstrui'), /^\(System Restore opens in a window of its own/);

// backups
t('the Backups share', last('dir /b B:\\', B), 'RECEPTION-PC');
const RC = 'robocopy Documents B:\\OFFICE-PC14\\Documents /e';
t('robocopy: the header', last(RC, B), /^\n-{79}\n   ROBOCOPY     ::     Robust File Copy for Windows {30}\n-{79}\n\n  Started : 09 December 2026 09:14:22\n   Source : C:\\Users\\Sam\\Documents\\\n     Dest : B:\\OFFICE-PC14\\Documents\\\n\n    Files : \*\.\*\n\t    \n  Options : \*\.\* \/S \/E \/DCOPY:DA \/COPY:DAT \/R:1000000 \/W:30 \n\n-{78}\n/);
t('robocopy: the files', last(RC, B), /\n\t  New Dir          3\tC:\\Users\\Sam\\Documents\\\n\t    New File  \t\t  10\.9 k\tbudget\.xlsx\n100%\n\t    New File  \t\t      94\tnotes\.txt\n100%\n/);
t('robocopy: the totals', last(RC, B), /\n {15}Total    Copied   Skipped  Mismatch    FAILED    Extras\n    Dirs :         2         2         0         0         0         0\n   Files :         5         5         0         0         0         0\n   Bytes :   210\.5 k   210\.5 k         0         0         0         0\n/);
t('the second run skips what’s the same', last(RC + '\n' + RC, B), /   Files :         5         0         5         0         0         0\n/);
t('and has no speed to report', last(RC + '\n' + RC, B).indexOf('Speed'), -1);
t('a changed file is Newer', last(RC + '\necho more >> Documents\\notes.txt\n' + RC, B), /\t    Newer     \t\t     100\tnotes\.txt\n/);
t('/mir /l lists an extra, and deletes nothing', last(RC + '\ndel Documents\\budget.xlsx\nrobocopy Documents B:\\OFFICE-PC14\\Documents /mir /l\ndir /b B:\\OFFICE-PC14\\Documents', B), /budget\.xlsx/);
t('/mir deletes it', last(RC + '\ndel Documents\\budget.xlsx\nrobocopy Documents B:\\OFFICE-PC14\\Documents /mir\ndir /b B:\\OFFICE-PC14\\Documents', B), 'Invoices\nnotes.txt\nreport.docx');
t('a source that isn’t there', last('robocopy Nope B:\\x /e', B), /ERROR 2 \(0x00000002\) Accessing Source Directory C:\\Users\\Sam\\Nope/);
t('a bad option', last('robocopy Documents B:\\x /zz', B), /ERROR : Invalid Parameter #3 : "\/zz"/);
t('the copy is judged', W.differ(W.shape(run('robocopy Documents B:\\OFFICE-PC14\\Documents', B).sim), W.shape(run(RC, B).sim), run('', B).sim.start), /The backup has no copy of invoice-1041\.pdf in \\\\files\\Backups\\OFFICE-PC14\\Documents\\Invoices yet\./);
t('Get-FileHash of a text file is its real SHA-256', last('Set-Content a.txt "abc" -NoNewline\nGet-FileHash a.txt | Select-Object -ExpandProperty Hash', '@ps'), /^[0-9A-F]{64}$/);
t('sha256 of abc', (() => { const r = run('Set-Content a.txt "x"', '@ps'); const f = r.sim.node(['C:', 'Users', 'Sam', 'a.txt']); f.text = 'abc'; return tidy(r.sim.psLine('(Get-FileHash a.txt).Hash').replace(/\n/g, '')); })(), 'BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD');
t('a copy has the same hash', last(RC + '\npowershell\n$a = Get-FileHash Documents\\budget.xlsx\n$b = Get-FileHash B:\\OFFICE-PC14\\Documents\\budget.xlsx\n$a.Hash -eq $b.Hash', B), 'True');
t('a changed file doesn’t', last(RC + '\necho more >> Documents\\notes.txt\npowershell\n(Get-FileHash Documents\\notes.txt).Hash -eq (Get-FileHash B:\\OFFICE-PC14\\Documents\\notes.txt).Hash', B), 'False');
t('the hash table', last('Get-FileHash Documents\\notes.txt', '@ps'), /^\nAlgorithm       Hash {67}Path\n---------       ---- {67}----\nSHA256          [0-9A-F]{64}       C:\\Users\\Sam\\Documents\\notes\.txt\n/);

// judging
const step = (code, setup, sol, extra) => Object.assign({ setup, sol }, extra || {});
t('judged: a group missing', chk(step('', '@admin', 'net localgroup Accounts /add'), '').msg, /There should be a local group called Accounts: `net localgroup Accounts \/add` makes it\./);
t('judged: someone missing from a group', chk(step('', '@admin\n@user Alex', 'net localgroup Accounts /add\nnet localgroup Accounts Jo /add\nnet localgroup Accounts Alex /add'), 'net localgroup Accounts /add\nnet localgroup Accounts Jo /add').msg, /Alex’s groups aren’t the ones asked for|Alex should be in/);
const FIN = '@admin\nmkdir C:\\Finance\nnet localgroup Accounts /add', FSOL = 'icacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove Users\nicacls C:\\Finance /remove "Authenticated Users"\nicacls C:\\Finance /grant Accounts:(OI)(CI)M';
t('judged: still inheriting', chk(step('', FIN, FSOL), 'icacls C:\\Finance /grant Accounts:(OI)(CI)M').msg, 'C:\\Finance still takes its permissions from the folder above. `icacls C:\\Finance /inheritance:d` stops that, and keeps a copy of them to change.');
t('judged: Users left in', chk(step('', FIN, FSOL), 'icacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove "Authenticated Users"\nicacls C:\\Finance /grant Accounts:(OI)(CI)M').msg, 'BUILTIN\\Users still has access to C:\\Finance. `icacls C:\\Finance /remove Users` takes it away.');
t('judged: a name with a space, quoted', chk(step('', FIN, FSOL), 'icacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove Users\nicacls C:\\Finance /grant Accounts:(OI)(CI)M').msg, /`icacls C:\\Finance \/remove "Authenticated Users"`/);
t('judged: the group not given access', chk(step('', FIN, FSOL), 'icacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove Users\nicacls C:\\Finance /remove "Authenticated Users"').msg, 'OFFICE-PC14\\Accounts should have (OI)(CI)(M) on C:\\Finance: `icacls C:\\Finance /grant Accounts:(OI)(CI)M`.');
t('judged: full control is too much', chk(step('', FIN, FSOL), 'icacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove Users\nicacls C:\\Finance /remove "Authenticated Users"\nicacls C:\\Finance /grant Accounts:(OI)(CI)F').msg, 'OFFICE-PC14\\Accounts has (OI)(CI)(F) on C:\\Finance, and should have (OI)(CI)(M): Modify, and no more.');
t('judged: another order passes', chk(step('', FIN, FSOL), 'icacls C:\\Finance /grant Accounts:(OI)(CI)M\nicacls C:\\Finance /inheritance:d\nicacls C:\\Finance /remove "Authenticated Users"\nicacls C:\\Finance /remove Users').ok, true);
t('judged: no share', chk(step('', REP, 'net share Reports=C:\\Reports /grant:Accounts,CHANGE'), '').msg, 'There should be a share called Reports, of C:\\Reports. `net share Reports=C:\\Reports` makes it.');
t('judged: the share’s permission', chk(step('', REP, 'net share Reports=C:\\Reports /grant:Accounts,CHANGE'), 'net share Reports=C:\\Reports').msg, 'The share Reports gives Everyone, READ, and it should give OFFICE-PC14\\Accounts, CHANGE. `/grant:` sets who may use it, and how.');
t('judged: still in the Run key', chk(step('', '', 'reg delete ' + RUN + ' /v PhotoSync /f'), 'reg query ' + RUN).msg, 'PhotoSync is still in the Run key, so it still starts at sign-in. `reg delete` with `/v PhotoSync` removes it.');
t('judged: too much removed', chk(step('', '', 'reg delete ' + RUN + ' /v PhotoSync /f'), 'reg delete ' + RUN + ' /f').msg, /OneDrive has gone from HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run, and it should still be there\./);
t('judged: a task still ready', chk(step('', '', 'schtasks /change /tn "PhotoSync Updater" /disable'), 'schtasks').msg, 'The task "PhotoSync Updater" is still Ready, so it will run again. `schtasks /change /tn "PhotoSync Updater" /disable` stops it, and keeps it.');
t('judged: in PowerShell, its cmdlet', chk(step('', '@ps', 'Disable-ScheduledTask -TaskName "PhotoSync Updater"'), 'Get-ScheduledTask').msg, /`Disable-ScheduledTask -TaskName "PhotoSync Updater"` stops it/);
t('judged: deleted, not disabled', chk(step('', '', 'schtasks /change /tn "PhotoSync Updater" /disable'), 'schtasks /delete /tn "PhotoSync Updater" /f').msg, 'The task "PhotoSync Updater" has been deleted. Disabling it would have kept it, in case it’s needed again.');
t('judged: no restore point', chk(step('', '@ps\n@admin', 'Checkpoint-Computer -Description "x"'), 'Get-ComputerRestorePoint').msg, /There’s no new restore point yet/);
t('judged: a backup with a file left out', chk(step('', B, RC), 'robocopy Documents B:\\OFFICE-PC14\\Documents *.xlsx /e').msg, /The backup has no copy of notes\.txt/);

// live: a question waits, and the window keeps its prompt
t('live: reg delete waits for an answer', run('reg delete ' + RUN + ' /v PhotoSync', '', true).ask, true);
t('live: and Enter alone isn’t an answer', run('reg delete ' + RUN + ' /v PhotoSync', '', true).blank, false);
t('live: schtasks /delete waits too', run('schtasks /delete /tn "PhotoSync Updater"', '', true).screen, /\(Y\/N\)\? $/);
t('live: a task that restarts the PC', run('schtasks /run /tn "PhotoSync Updater"', '', true).screen, /\(The PC restarts\. Once it’s back, Command Prompt is opened again\.\)\n\nC:\\Users\\Sam>$/);

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
