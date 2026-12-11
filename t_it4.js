// Tests for Level 4 of the practice Windows PC (sim-win.js): Microsoft Defender and System Restore, the firewall and the network's
// category, BitLocker, a domain and a session on DC01, Remote Desktop's rules, and Wi-Fi:  node t_it4.js
const W = require('./sim-win.js');
let n = 0, bad = 0;
const t = (name, got, want) => { n++; const ok = want instanceof RegExp ? want.test(got) : got === want; if (!ok) { bad++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got).slice(0, 700) + '\n  want: ' + want); } };
const run = (code, setup, live) => W.run(code, { setup: setup || '', live: !!live });
const last = (code, setup) => { const r = run(code, setup); return r.outs[r.outs.length - 1]; };
const tidy = s => String(s).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, '');
const step = (q, setup, sol, o) => Object.assign({ t: 'code', q, setup, sol }, o || {});
const chk = (s, code) => W.check(s, code);
const PS = '@ps\n@admin', MAL = '@ps\n@admin\n@malware', DOM = '@domain Jo locked\n@ps\n@admin', DLOG = 'Get-WinEvent -LogName "Microsoft-Windows-Windows Defender/Operational"';

// Defender's state
t('status: three properties make a table', tidy(last('Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled, RealTimeProtectionEnabled', '@ps')), 'AMServiceEnabled AntivirusEnabled RealTimeProtectionEnabled\n---------------- ---------------- -------------------------\n            True             True                      True');
t('status: on its own, a list in Microsoft’s example order', last('Get-MpComputerStatus', '@ps'), /^\n\nAMEngineVersion {17}: 1\.1\.26110\.2\nAMProductVersion {16}: 4\.18\.26110\.3\nAMRunningMode {19}: Normal\n[\s\S]*RealTimeScanDirection {11}: 0\n\n\n\(The practice PC lists the properties in Microsoft’s own example/);
t('status: thirty-three properties', (last('Get-MpComputerStatus', '@ps').match(/^\w+ +:/gm) || []).length, 33);
t('status: the note is left off when piped on', /practice PC lists/.test(last('Get-MpComputerStatus | Format-List AntivirusSignatureAge', '@ps')), false);
t('signatures: a day old', last('Get-MpComputerStatus | Format-List AntivirusSignatureVersion, AntivirusSignatureLastUpdated, AntivirusSignatureAge', '@ps'), /AntivirusSignatureVersion     : 1\.441\.212\.0\nAntivirusSignatureLastUpdated : 08\/12\/2026 14:22:07\nAntivirusSignatureAge         : 1/);
t('a full scan has never run', last('Get-MpComputerStatus | Format-List FullScanAge, FullScanEndTime', '@ps'), /FullScanAge     : 4294967295\nFullScanEndTime :\n/);
t('Update-MpSignature prints nothing', last('Update-MpSignature', PS), '');
t('and the signatures are new', last('Update-MpSignature\nGet-MpComputerStatus | Format-List AntivirusSignatureVersion, AntivirusSignatureAge', PS), /1\.441\.236\.0\nAntivirusSignatureAge     : 0/);
t('and Defender’s log says so', last('Update-MpSignature\n' + DLOG + ' -MaxEvents 1', PS), /2000 Information      Antivirus signature version was updated\./);
t('offline, no update', last('Update-MpSignature', '@ps\n@admin\n@unplug'), /can’t reach the internet just now/);
t('offline, the signatures stay as they were', last('Update-MpSignature\nGet-MpComputerStatus | Format-List AntivirusSignatureAge', '@ps\n@admin\n@internet down'), /AntivirusSignatureAge : 1/);
t('a quick scan prints nothing', last('Start-MpScan -ScanType QuickScan', PS), '');
t('and is today’s', last('Start-MpScan -ScanType QuickScan\nGet-MpComputerStatus | Format-List QuickScanEndTime, QuickScanAge', PS), /QuickScanEndTime : 09\/12\/2026 09:14:45\nQuickScanAge     : 0/);
t('Start-MpScan alone is a quick scan', last('Start-MpScan\nGet-MpComputerStatus | Format-List LastQuickScanSource', PS), /LastQuickScanSource : 1/);
t('a scan type that doesn’t exist', run('Start-MpScan -ScanType DeepScan', PS).err, /does not belong to the set\n"QuickScan,FullScan,CustomScan"/);
t('no threats on a clean PC', last('Get-MpThreat', PS), '');
t('Defender Offline is a note', last('Start-MpWDOScan', PS), /restarts the PC and scans it before Windows starts/);

// @malware: a trojan Defender couldn't finish with
t('the trojan’s file is in Downloads', last('dir Downloads', '@malware'), /1,183,744 Invoice-0412\.pdf\.exe/);
t('and its program is running', last('tasklist /fi "imagename eq Invoice*"', '@malware'), /Invoice-0412\.pdf\.exe +7720 Console/);
t('Get-MpThreat: active, and it ran', last('Get-MpThreat', MAL), /CategoryID       : 8\nDidThreatExecute : True\nIsActive         : True\nResources        : \{file:_C:\\Users\\Sam\\Downloads\\Invoice-0412\.pdf\.exe\}\nRollupStatus     : 1\nSchemaVersion    : 1\.0\.0\.0\nSeverityID       : 4\nThreatID         : 2147812345\nThreatName       : Trojan:Win32\/Invoicer\.A\nTypeID           : 0\nPSComputerName   :/);
t('Get-MpThreatDetection: the action failed, and a full scan is wanted', last('Get-MpThreatDetection', MAL), /ActionSuccess +: False\nAdditionalActionsBitMask +: 4\nAMProductVersion[\s\S]*ThreatStatusErrorCode +: -2147024864\nThreatStatusID +: 102/);
t('-ThreatID picks one', last('Get-MpThreat -ThreatID 2147812345 | Format-List ThreatName', MAL), /ThreatName : Trojan:Win32\/Invoicer\.A/);
t('-ThreatID that isn’t there', last('Get-MpThreat -ThreatID 1', MAL), '');
t('Defender’s log: 1118 then 1116', tidy(last(DLOG + ' -MaxEvents 2', MAL)), '   ProviderName: Microsoft-Windows-Windows Defender\n\nTimeCreated                      Id LevelDisplayName Message\n-----------                      -- ---------------- -------\n09/12/2026 08:47:13            1118 Warning          Microsoft Defender Antivirus encountered a noncritical error wh...\n09/12/2026 08:47:12            1116 Warning          Microsoft Defender Antivirus detected malware or other potentia...');
t('the 1118 in full names the file in use', last('(' + DLOG + ' -MaxEvents 1).Message', MAL), /Error description: The process cannot access the file because it is being used by another process\./);
t('a filter by Id finds Defender’s events too', last('Get-WinEvent -FilterHashtable @{LogName=\'Microsoft-Windows-Windows Defender/Operational\'; Id=1116} | Format-List Id', MAL), /Id : 1116/);
t('a quick scan leaves it, as Defender asked for a full one', last('Start-MpScan -ScanType QuickScan\nGet-MpThreat | Format-List IsActive', MAL), /IsActive : True/);
t('a full scan deals with it', last('Start-MpScan -ScanType FullScan\nGet-MpThreat | Format-List IsActive', MAL), /IsActive : False/);
t('the program has ended', last('Start-MpScan -ScanType FullScan\nGet-Process -Name Invoice*', MAL), '');
t('the file has gone', /Invoice/.test(last('Start-MpScan -ScanType FullScan\ndir C:\\Users\\Sam\\Downloads', MAL)), false);
t('the detection now succeeded', last('Start-MpScan -ScanType FullScan\nGet-MpThreatDetection | Format-List ActionSuccess, ThreatStatusID', MAL), /ActionSuccess  : True\nThreatStatusID : 3/);
t('and 1117 is in the log', last('Start-MpScan -ScanType FullScan\n' + DLOG + ' -MaxEvents 1 | Format-List Id', MAL), /Id : 1117/);
t('Remove-MpThreat does the same', last('Remove-MpThreat\nGet-MpThreat | Format-List IsActive', MAL), /IsActive : False/);
t('a custom scan of Downloads too', last('Start-MpScan -ScanType CustomScan -ScanPath C:\\Users\\Sam\\Downloads\nGet-MpThreat | Format-List IsActive', MAL), /IsActive : False/);
t('a restart ends the program, and the threat stays', last('Restart-Computer\nGet-MpThreat | Format-List IsActive', MAL), /IsActive : True/);

// System Restore off and on
t('Disable-ComputerRestore prints nothing', last('Disable-ComputerRestore -Drive "C:\\"', PS), '');
t('and the restore points have gone', last('Disable-ComputerRestore -Drive "C:\\"\nGet-ComputerRestorePoint', PS), '');
t('it needs an administrator', run('Disable-ComputerRestore -Drive "C:\\"', '@ps').err, /Access denied/);
t('it needs a drive', run('Disable-ComputerRestore', PS).err, /missing mandatory parameters: Drive/);
t('no restore point while it’s off', last('Disable-ComputerRestore -Drive "C:\\"\nCheckpoint-Computer -Description "x"', PS), /System Protection is off for drive C/);
t('back on, a restore point again, numbered on', last('Disable-ComputerRestore -Drive "C:\\"\nEnable-ComputerRestore -Drive "C:\\"\nCheckpoint-Computer -Description "After malware removal"\nGet-ComputerRestorePoint', PS), /09\/12\/2026 09:14:31    After malware removal          13 /);
t('Level 3’s restore points are untouched otherwise', last('Get-ComputerRestorePoint', PS), /Installed PhotoSync/);

// the firewall, and the network's category
t('Get-NetConnectionProfile: the office is Private', tidy(last('Get-NetConnectionProfile', '@ps')), 'Name             : office.example\nInterfaceAlias   : Ethernet\nInterfaceIndex   : 12\nNetworkCategory  : Private\nIPv4Connectivity : Internet\nIPv6Connectivity : NoTraffic');
t('no internet: LocalNetwork', last('Get-NetConnectionProfile', '@ps\n@internet down'), /IPv4Connectivity : LocalNetwork/);
t('no cable, no profile', last('Get-NetConnectionProfile', '@ps\n@unplug'), '');
t('a 169.254 address is an unidentified, Public network', last('Get-NetConnectionProfile', '@ps\n@apipa'), /Name {13}: Unidentified network[\s\S]*NetworkCategory  : Public/);
t('@public', last('Get-NetConnectionProfile | Format-List NetworkCategory', '@ps\n@public'), /NetworkCategory : Public/);
t('Set-NetConnectionProfile makes it Private', last('Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private\nGet-NetConnectionProfile | Format-List NetworkCategory', '@ps\n@admin\n@public'), /NetworkCategory : Private/);
t('it needs an administrator', run('Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private', '@ps\n@public').err, /Access denied/);
t('a category that doesn’t exist', run('Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Home', PS).err, /Public, Private, DomainAuthenticated/);
t('the firewall’s three profiles', tidy(last('Get-NetFirewallProfile | Format-Table Name, Enabled', '@ps')), 'Name    Enabled\n----    -------\nDomain     True\nPrivate    True\nPublic     True');
t('one profile in full', last('Get-NetFirewallProfile -Name Public', '@ps'), /^\n\nName {28}: Public\nEnabled {25}: True\nDefaultInboundAction {12}: NotConfigured[\s\S]*LogFileName {21}: %systemroot%\\system32\\LogFiles\\Firewall\\pfirewall\.log\nLogMaxSizeKilobytes {13}: 4096[\s\S]*DisabledInterfaceAliases {8}: \{NotConfigured\}/);
t('-Profile works as well as -Name', last('Get-NetFirewallProfile -Profile Domain | Format-List Name', '@ps'), /Name : Domain/);
t('a profile that doesn’t exist', run('Get-NetFirewallProfile -Name Office', '@ps').err, /No MSFT_NetFirewallProfile objects found with property 'Name' equal to 'Office'/);
t('@fw off Private', last('Get-NetFirewallProfile | Format-Table Name, Enabled', '@ps\n@fw off Private'), /Private   False/);
t('Set-NetFirewallProfile switches it on, and prints nothing', last('Set-NetFirewallProfile -Profile Private -Enabled True', '@ps\n@admin\n@fw off Private'), '');
t('and it is on', last('Set-NetFirewallProfile -Profile Private -Enabled True\nGet-NetFirewallProfile -Name Private | Format-List Enabled', '@ps\n@admin\n@fw off Private'), /Enabled : True/);
t('several at once, with commas', last('Set-NetFirewallProfile -Profile Domain,Private,Public -Enabled False\nGet-NetFirewallProfile | Format-Table Name, Enabled', PS), /Domain    False\nPrivate   False\nPublic    False/);
t('it needs an administrator', run('Set-NetFirewallProfile -Profile Private -Enabled True', '@ps').err, /Access denied/);
t('Enabled takes True, False or NotConfigured', run('Set-NetFirewallProfile -Profile Private -Enabled On', PS).err, /False, True, NotConfigured/);

// Remote Desktop's rules
t('the rules, off, as a table', tidy(last('Get-NetFirewallRule -DisplayGroup "Remote Desktop" | Format-Table DisplayName, Enabled, Direction', '@ps')), 'DisplayName                         Enabled Direction\n-----------                         ------- ---------\nRemote Desktop - User Mode (TCP-In)   False   Inbound\nRemote Desktop - User Mode (UDP-In)   False   Inbound\nRemote Desktop - Shadow (TCP-In)      False   Inbound');
t('one rule in full', last('Get-NetFirewallRule -Name RemoteDesktop-UserMode-In-TCP', '@ps'), /Name +: RemoteDesktop-UserMode-In-TCP\nDisplayName +: Remote Desktop - User Mode \(TCP-In\)\nDescription +: Inbound rule for the Remote Desktop service to allow RDP traffic\. \[TCP 3389\]/);
t('every rule: a note says there are more', last('Get-NetFirewallRule', '@ps'), /A real PC has hundreds/);
t('another group: the same note', last('Get-NetFirewallRule -DisplayGroup "File and Printer Sharing"', '@ps'), /keeps only the Remote Desktop rules/);
t('@rdp switches them on, and the service', last('Get-Service TermService', '@ps\n@rdp'), /Running  TermService/);
t('@rdp rules off', last('Get-NetFirewallRule -DisplayGroup "Remote Desktop" | Format-Table DisplayName, Enabled', '@ps\n@rdp rules off'), /\(TCP-In\)   False/);
t('Enable-NetFirewallRule, a group at a time', last('Enable-NetFirewallRule -DisplayGroup "Remote Desktop"\nGet-NetFirewallRule -DisplayGroup "Remote Desktop" | Format-Table DisplayName, Enabled', PS), /User Mode \(TCP-In\)    True\n.*User Mode \(UDP-In\)    True\n.*Shadow \(TCP-In\)       True/);
t('or one rule by its name', last('Enable-NetFirewallRule -DisplayName "Remote Desktop - User Mode (TCP-In)"\nGet-NetFirewallRule | Format-Table DisplayName, Enabled', PS), /\(TCP-In\)    True\n.*\(UDP-In\)   False/);
t('it needs an administrator', run('Enable-NetFirewallRule -DisplayGroup "Remote Desktop"', '@ps').err, /Access denied/);
t('it needs to be told which', run('Enable-NetFirewallRule', PS).err, /missing mandatory parameters/);
t('the service runs again after a restart, with Remote Desktop on', last('Restart-Computer\nGet-Service TermService', '@ps\n@rdp'), /Running  TermService/);
t('Quick Assist is a window', last('quickassist', ''), /Quick Assist opens in a window of its own/);
t('and from PowerShell', last('quickassist', '@ps'), /Quick Assist opens in a window of its own/);

// BitLocker
t('manage-bde -status, off', last('manage-bde -status C:', '@admin'), /Volume C: \[Windows\]\n\[OS Volume\]\n\n    Size:                 476\.00 GB\n    BitLocker Version:    None\n    Conversion Status:    Fully Decrypted\n    Percentage Encrypted: 0\.0%\n    Encryption Method:    None\n    Protection Status:    Protection Off\n    Lock Status:          Unlocked\n    Identification Field: None\n    Key Protectors:       None Found/);
t('manage-bde -status, on', last('manage-bde -status C:', '@admin\n@bitlocker'), /^BitLocker Drive Encryption: Configuration Tool version 10\.0\.26100\nCopyright \(C\) 2013 Microsoft Corporation\. All rights reserved\.\n\nDisk volumes that can be protected with\nBitLocker Drive Encryption:\nVolume C: \[Windows\][\s\S]*Conversion Status:    Used Space Only Encrypted\n    Percentage Encrypted: 100\.0%\n    Encryption Method:    XTS-AES 128\n    Protection Status:    Protection On[\s\S]*Key Protectors:\n        TPM\n        Numerical Password\n$/);
t('/status works as -status', last('manage-bde /status', '@admin\n@bitlocker'), /Protection On/);
t('manage-bde needs an administrator', last('manage-bde -status', '@bitlocker'), /need an administrator’s Command Prompt/);
t('the key protectors, with the recovery key', last('manage-bde -protectors -get C:', '@admin\n@bitlocker'), /All Key Protectors\n\n    TPM:\n      ID: \{8D1F2A6B-4C3E-4F7A-9B21-5E6D7C8A9B0F\}\n      PCR Validation Profile:\n        7, 11\n        \(Uses Secure Boot for integrity validation\)\n\n    Numerical Password:\n      ID: \{6E3C9A12-7B4D-4E8F-A2C1-0D9B8E7F6A54\}\n      Password:\n        412357-090035-318769-664422-105633-562463-031020-701580/);
t('each block of the recovery key is a multiple of 11, as BitLocker’s are', '412357-090035-318769-664422-105633-562463-031020-701580'.split('-').every(b => +b % 11 === 0), true);
t('no BitLocker, no protectors', last('manage-bde -protectors -get C:', '@admin'), /has no key protectors to list/);
t('another drive', run('manage-bde -status D:', '@admin').err, /The parameter is incorrect/);
t('manage-bde in PowerShell', last('manage-bde -status C:', '@ps\n@admin\n@bitlocker'), /Protection On/);
t('Get-BitLockerVolume: Microsoft’s two-line headings', tidy(last('Get-BitLockerVolume', '@ps\n@admin\n@bitlocker')), 'VolumeType      Mount CapacityGB VolumeStatus           Encryption KeyProtector              AutoUnlock Protection\n                Point                                   Percentage                           Enabled    Status\n----------      ----- ---------- ------------           ---------- ------------              ---------- ----------\nOperatingSystem C:        476.00 FullyEncrypted         100        {Tpm, RecoveryPassword}              On');
t('Get-BitLockerVolume, off', last('Get-BitLockerVolume', PS), /OperatingSystem C:        476\.00 FullyDecrypted         0          \{\}                                   Off/);
t('as a list, in Microsoft’s order', last('Get-BitLockerVolume -MountPoint C: | Format-List', '@ps\n@admin\n@bitlocker'), /ComputerName {9}: OFFICE-PC14\nMountPoint {11}: C:\nEncryptionMethod {5}: XtsAes128\nAutoUnlockEnabled    :\nAutoUnlockKeyStored  : False\nMetadataVersion {6}: 2\nVolumeStatus {9}: FullyEncrypted\nProtectionStatus {5}: On\nLockStatus {11}: Unlocked\nEncryptionPercentage : 100\nWipePercentage {7}: 0\nVolumeType {11}: OperatingSystem\nCapacityGB {11}: 475\.9999\nKeyProtector {9}: \{Tpm, RecoveryPassword\}/);
t('it needs an administrator', last('Get-BitLockerVolume', '@ps\n@bitlocker'), /need an administrator’s Command Prompt or PowerShell/);
t('a drive that isn’t there', run('Get-BitLockerVolume -MountPoint E:', PS).err, /BitLocker volume E: was not found/);
t('Suspend-BitLocker: protection off', last('Suspend-BitLocker -MountPoint "C:" -RebootCount 1', '@ps\n@admin\n@bitlocker'), /FullyEncrypted         100        \{Tpm, RecoveryPassword\}              Off/);
t('suspended, manage-bde says Protection Off', last('Suspend-BitLocker -MountPoint "C:"\nmanage-bde -status', '@ps\n@admin\n@bitlocker'), /Protection Status:    Protection Off/);
t('one restart later, it’s back on', last('Suspend-BitLocker -MountPoint "C:" -RebootCount 1\nRestart-Computer\nGet-BitLockerVolume | Format-List ProtectionStatus', '@ps\n@admin\n@bitlocker'), /ProtectionStatus : On/);
t('with no -RebootCount, one restart', last('Suspend-BitLocker -MountPoint "C:"\nRestart-Computer\nGet-BitLockerVolume | Format-List ProtectionStatus', '@ps\n@admin\n@bitlocker'), /ProtectionStatus : On/);
t('two restarts for 2', last('Suspend-BitLocker -MountPoint "C:" -RebootCount 2\nRestart-Computer\nGet-BitLockerVolume | Format-List ProtectionStatus', '@ps\n@admin\n@bitlocker'), /ProtectionStatus : Off/);
t('0 waits for Resume-BitLocker', last('Suspend-BitLocker -MountPoint "C:" -RebootCount 0\nRestart-Computer\nRestart-Computer\nGet-BitLockerVolume | Format-List ProtectionStatus', '@ps\n@admin\n@bitlocker'), /ProtectionStatus : Off/);
t('Resume-BitLocker', last('Suspend-BitLocker -MountPoint "C:" -RebootCount 0\nResume-BitLocker -MountPoint "C:"', '@ps\n@admin\n@bitlocker'), /Tpm, RecoveryPassword\}              On/);
t('a shut down doesn’t count', last('Suspend-BitLocker -MountPoint "C:"\nStop-Computer\nGet-BitLockerVolume | Format-List ProtectionStatus', '@ps\n@admin\n@bitlocker'), /ProtectionStatus : Off/);
t('nothing to suspend', last('Suspend-BitLocker -MountPoint "C:"', PS), /nothing to suspend/);
t('turning it on is a note', last('manage-bde -on C:', '@admin'), /`-on` turns BitLocker on/);

// a domain
t('whoami in the domain', last('whoami', '@domain'), 'office\\sam');
t('and as ITAdmin', last('whoami', '@domain\n@admin'), 'office\\itadmin');
t('whoami without one is as before', last('whoami', ''), 'office-pc14\\sam');
t('systeminfo names the domain', last('systeminfo', '@domain'), /OS Configuration:          Member Workstation[\s\S]*Domain:                    office\.example\nLogon Server:              \\\\DC01/);
t('and without one, WORKGROUP', last('systeminfo | find "Domain"', ''), 'Domain:                    WORKGROUP');
t('%LOGONSERVER%', last('echo %LOGONSERVER%', '@domain'), '\\\\DC01');
t('%USERDOMAIN%', last('echo %USERDOMAIN%', '@domain'), 'OFFICE');
t('$env:USERDOMAIN in PowerShell', last('$env:USERDOMAIN', '@domain\n@ps'), 'OFFICE');
t('Win32_ComputerSystem’s Domain', last('(Get-CimInstance Win32_ComputerSystem).Domain', '@domain\n@ps'), 'office.example');
t('DNS is the domain controller', last('ipconfig /all', '@domain'), /DNS Servers . . . . . . . . . . . : 192\.168\.1\.5/);
t('and the PC finds it', last('nslookup dc01', '@domain'), /Address:  192\.168\.1\.5\n\nName:    dc01\.office\.example\nAddress:  192\.168\.1\.5/);
t('ping dc01', last('ping -n 1 dc01', '@domain'), /Reply from 192\.168\.1\.5: bytes=32 time<1ms TTL=128/);
t('names on the internet still work', last('ping -n 1 www.loop.example', '@domain'), /Reply from 203\.0\.113\.80/);
t('no DC01 without a domain', last('ping -n 1 dc01', ''), /could not find host dc01/);
t('WinRM answers on DC01', last('Test-NetConnection DC01 -Port 5985', '@domain\n@ps'), /TcpTestSucceeded : True/);
t('dsregcmd /status, joined to a domain', last('dsregcmd /status', '@domain'), /^\n\+-{70}\+\n\| Device State {57}\|\n\+-{70}\+\n {13}AzureAdJoined : NO\n {10}EnterpriseJoined : NO\n {14}DomainJoined : YES\n {16}DomainName : OFFICE\n\+-{70}\+/);
t('dsregcmd /status, in a workgroup', last('dsregcmd /status', ''), / {14}DomainJoined : NO\n\+-{70}\+\n\n\+-{70}\+\n\| User State/);
t('dsregcmd /status, Entra', last('dsregcmd /status', '@entra'), / {13}AzureAdJoined : YES[\s\S]*TenantName : Office Example Ltd[\s\S]*MdmUrl : https:\/\/enrollment\.manage\.microsoft\.com\/enrollmentserver\/discovery\.svc[\s\S]*AzureAdPrt : YES/);
t('dsregcmd without /status', last('dsregcmd', ''), /knows `dsregcmd \/status`/);
t('dsregcmd /? is a note too', last('dsregcmd /?', ''), /knows `dsregcmd \/status`/);
t('net user /domain, joined', last('net user Jo /domain', '@domain Jo locked'), /^The request will be processed at a domain controller for domain office\.example\.\n\nUser name                    jo\nFull Name                    Jo Patel[\s\S]*Account active               Locked[\s\S]*Global Group memberships     \*Domain Users\nThe command completed successfully\.$/);
t('the list of domain accounts', last('net user /domain', '@domain'), /User accounts for \\\\DC01\.office\.example\n\n-{79}\nAdministrator            Guest                    itadmin\njo                       krbtgt                   sam\nThe command completed successfully\./);
t('net user /domain in a workgroup', run('net user Jo /domain', '').err, /System error 1355 has occurred\.\n\nThe specified domain either does not exist or could not be contacted\./);
t('changes through net user /domain are a note', last('net user Jo /active:yes /domain', '@domain\n@admin'), /Active Directory’s own tools/);
t('an account that isn’t there', run('net user Pat /domain', '@domain').err, /user name could not be found/);
t('gpresult /r names the domain’s policies', last('gpresult /r', '@domain\n@admin'), /RSOP data for OFFICE\\itadmin on OFFICE-PC14[\s\S]*COMPUTER SETTINGS\n-{18}\n    CN=OFFICE-PC14,OU=PCs,DC=office,DC=example\n[\s\S]*Group Policy was applied from:      DC01\.office\.example[\s\S]*Domain Type:                        Windows 2008 or later\n\n    Applied Group Policy Objects\n    -{29}\n        Office PCs\n        Default Domain Policy/);
t('the user’s part alone for Sam', /COMPUTER SETTINGS/.test(last('gpresult /r', '@domain')), false);
t('the firewall’s category in a domain', last('Get-NetConnectionProfile | Format-List NetworkCategory', '@domain\n@ps'), /NetworkCategory : DomainAuthenticated/);
t('which can’t be set by hand', last('Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private', '@domain\n@ps\n@admin'), /sets a domain network’s category itself/);

// a session on DC01
t('Enter-PSSession changes the prompt', run('Enter-PSSession DC01', DOM).screen, /\[DC01\]: PS C:\\Users\\ITAdmin\\Documents> $/);
t('and the live prompt', run('Enter-PSSession DC01', DOM, true).screen, /\[DC01\]: PS C:\\Users\\ITAdmin\\Documents> $/);
t('hostname is DC01’s', last('Enter-PSSession DC01\nhostname', DOM), 'DC01');
t('whoami there', last('Enter-PSSession DC01\nwhoami', DOM), 'office\\itadmin');
t('exit comes back', run('Enter-PSSession DC01\nexit', DOM).screen, /> exit\nPS C:\\WINDOWS\\system32> $/);
t('so does Exit-PSSession', last('Enter-PSSession DC01\nExit-PSSession\nhostname', DOM), 'OFFICE-PC14');
t('by its full name too', run('Enter-PSSession -ComputerName dc01.office.example', DOM).screen, /\[DC01\]: PS/);
t('Sam may not', run('Enter-PSSession DC01', '@domain\n@ps').err, /^Enter-PSSession : Connecting to remote server DC01 failed with the following error message : Access is denied\. For more\ninformation, see the about_Remote_Troubleshooting Help topic\.\nAt line:1 char:1[\s\S]*CategoryInfo          : InvalidArgument: \(DC01:String\) \[Enter-PSSession\], PSRemotingTransportException\n    \+ FullyQualifiedErrorId : CreateRemoteRunspaceFailed$/);
t('no domain, no DC01', last('Enter-PSSession DC01', PS), /only to DC01, the domain controller, in the lessons where the office has a domain/);
t('another PC is a note', last('Enter-PSSession files', DOM), /only to DC01/);
t('the AD cmdlets aren’t on OFFICE-PC14', run('Get-ADUser Jo', DOM).err, /The term 'Get-ADUser' is not recognized/);
t('Get-ADUser on DC01: alphabetical, as the module lists them', tidy(last('Enter-PSSession DC01\nGet-ADUser Jo', DOM)), 'DistinguishedName : CN=Jo Patel,OU=Staff,DC=office,DC=example\nEnabled           : True\nGivenName         : Jo\nName              : Jo Patel\nObjectClass       : user\nObjectGUID        : b17e9d40-2c6a-4f83-8e1b-5a9d3c70e216\nSamAccountName    : jo\nSID               : S-1-5-21-2384710423-3906155823-1652339017-1105\nSurname           : Patel\nUserPrincipalName : jo@office.example');
t('-Properties LockedOut adds it in its place', last('Enter-PSSession DC01\nGet-ADUser Jo -Properties LockedOut', DOM), /GivenName {9}: Jo\nLockedOut {9}: True\nName/);
t('by distinguished name', last('Enter-PSSession DC01\nGet-ADUser "CN=Jo Patel,OU=Staff,DC=office,DC=example" | Format-List SamAccountName', DOM), /SamAccountName : jo/);
t('-Filter * lists everyone', (last('Enter-PSSession DC01\nGet-ADUser -Filter *', DOM).match(/^DistinguishedName/gm) || []).length, 6);
t('another filter is a note', last('Enter-PSSession DC01\nGet-ADUser -Filter "Name -like \'J*\'"', DOM), /takes an account’s name/);
t('someone who isn’t there', run('Enter-PSSession DC01\nGet-ADUser Pat', DOM).err, /^Get-ADUser : Cannot find an object with identity: 'Pat' under: 'DC=office,DC=example'\.[\s\S]*ADIdentityNotFoundException/);
t('Search-ADAccount -LockedOut', tidy(last('Enter-PSSession DC01\nSearch-ADAccount -LockedOut | Format-Table Name, ObjectClass -AutoSize', DOM)), 'Name     ObjectClass\n----     -----------\nJo Patel user');
t('Search-ADAccount -AccountDisabled', last('Enter-PSSession DC01\nSearch-ADAccount -AccountDisabled | Format-Table Name', DOM), /Guest\nkrbtgt/);
t('Unlock-ADAccount prints nothing', last('Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo', DOM), '');
t('and Jo is unlocked', last('Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo\nGet-ADUser Jo -Properties LockedOut | Format-List LockedOut', DOM), /LockedOut : False/);
t('net user /domain agrees', last('Enter-PSSession DC01\nUnlock-ADAccount Jo\nexit\nnet user Jo /domain', DOM), /Account active               Yes/);
t('down the pipeline', last('Enter-PSSession DC01\nSearch-ADAccount -LockedOut | Unlock-ADAccount\nSearch-ADAccount -LockedOut', DOM), '');
t('the lock-out’s cause, in DC01’s Security log', last('Enter-PSSession DC01\nGet-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740} -MaxEvents 1 | Format-List TimeCreated, Message', DOM), /TimeCreated : 09\/12\/2026 08:58:12\nMessage     : A user account was locked out\.[\s\S]*Account Name:\t\tjo[\s\S]*Caller Computer Name:\tRECEPTION-PC/);
t('two lock-outs, two mornings', (last('Enter-PSSession DC01\nGet-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740}', DOM).match(/4740/g) || []).length, 2);
t('OFFICE-PC14’s own log is different', /RECEPTION-PC/.test(last('Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740} | Format-List Message', DOM)), false);
t('anything else on DC01 is a note', last('Enter-PSSession DC01\nGet-Service', DOM), /session on DC01 runs the Active Directory cmdlets/);
t('a program too', last('Enter-PSSession DC01\nipconfig', DOM), /session on DC01 runs/);
t('a second session is a note', last('Enter-PSSession DC01\nEnter-PSSession DC01', DOM), /already in a session on DC01/);
const pw = run('Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset\nTemp-4417-Pear\nTemp-4417-Pear', DOM);
t('a reset asks twice, with stars', pw.screen, /> Set-ADAccountPassword -Identity Jo -Reset\nPlease enter the desired password for 'CN=Jo Patel,OU=Staff,DC=office,DC=example'\nPassword:\*{14}\nRepeat Password:\*{14}\n\[DC01\]: PS/);
t('the password never shows', /Temp-4417-Pear/.test(pw.screen), false);
t('and it is set', pw.sim.dom.users.jo.pw, 'Temp-4417-Pear');
t('a reset doesn’t unlock', pw.sim.dom.users.jo.locked, true);
t('live: the question hides what’s typed', run('Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset', DOM, true).hide, true);
t('passwords that differ: asked again', last('Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset\nOne-1111-Pear\nTwo-2222-Pear', DOM), /\nPlease enter the desired password for 'CN=Jo Patel/);
t('without -Reset, the old one first', run('Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo', DOM).screen, /Please enter the current password for 'CN=Jo Patel,OU=Staff,DC=office,DC=example'\nPassword:$/);
t('and a wrong old one fails', run('Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo\nguess\nNew-1234-Pear\nNew-1234-Pear', DOM).err, /The specified network password is not correct\./);
t('-NewPassword with a SecureString', run('Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset -NewPassword (ConvertTo-SecureString -AsPlainText "Temp-4417-Pear" -Force)', DOM).sim.dom.users.jo.pw, 'Temp-4417-Pear');
t('Set-ADUser -ChangePasswordAtLogon', run('Enter-PSSession DC01\nSet-ADUser -Identity Jo -ChangePasswordAtLogon $true', DOM).sim.dom.users.jo.must, true);
t('a restart there is a note, not OFFICE-PC14’s', run('Enter-PSSession DC01\nRestart-Computer', DOM).screen, /session on DC01 runs[\s\S]*\n\[DC01\]: PS C:\\Users\\ITAdmin\\Documents> $/);
t('a restart of OFFICE-PC14 ends the session', run('Enter-PSSession DC01\nexit\nEnter-PSSession DC01\nexit\nRestart-Computer', DOM).screen, /PowerShell is opened again\.\)\nPS C:\\WINDOWS\\system32> $/);

// Wi-Fi
t('no Wi-Fi card', last('netsh wlan show profiles', ''), 'There is no wireless interface on the system.');
t('the saved profiles', last('netsh wlan show profiles', '@wifi'), '\nProfiles on interface Wi-Fi:\n\nGroup policy profiles (read only)\n---------------------------------\n    <None>\n\nUser profiles\n-------------\n    All User Profile     : Office-Staff\n    All User Profile     : Office-Guest\n');
t('the interface', last('netsh wlan show interfaces', '@wifi'), /^\nThere is 1 interface on the system:\n\n    Name                   : Wi-Fi\n    Description            : Intel\(R\) Wi-Fi 6E AX211 160MHz\n[\s\S]*    State                  : connected\n    SSID                   : Office-Staff\n[\s\S]*    Signal                 : 88%\n    Profile                : Office-Staff\n\n    Hosted network status  : Not available/);
t('deleting a profile', last('netsh wlan delete profile name="Office-Guest"', '@wifi'), 'Profile "Office-Guest" is deleted from interface "Wi-Fi".');
t('and it’s gone', /Office-Guest/.test(last('netsh wlan delete profile name="Office-Guest"\nnetsh wlan show profiles', '@wifi')), false);
t('the name may come without name=', last('netsh wlan delete profile Office-Guest', '@wifi'), /is deleted from interface/);
t('a profile that isn’t there', run('netsh wlan delete profile name="Cafe"', '@wifi').err, /Profile "Cafe" is not found on any interface\./);
t('connecting', last('netsh wlan delete profile name="Office-Staff"\nnetsh wlan connect name="Office-Guest"\nnetsh wlan show interfaces', '@wifi'), /SSID                   : Office-Guest/);
t('forgetting the one in use disconnects', last('netsh wlan delete profile name="Office-Staff"\nnetsh wlan show interfaces', '@wifi'), /State                  : disconnected\n\n    Hosted/);
t('a profile’s settings are a note', last('netsh wlan show profile name="Office-Staff"', '@wifi'), /doesn’t show a profile’s settings/);
t('other netsh is a note', last('netsh advfirewall show allprofiles', ''), /doesn’t have that command/);
t('ipconfig lists the Wi-Fi too', last('ipconfig', '@wifi'), /\n\nWireless LAN adapter Wi-Fi:\n\n   Connection-specific DNS Suffix  \. : office\.example\n   Link-local IPv6 Address \. \. \. \. \. : fe80::3c2a:91d4:7b0e:5f12%15\n   IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.37/);
t('ipconfig without it, as before', /Wireless/.test(last('ipconfig', '')), false);
t('Get-NetAdapter lists both', last('Get-NetAdapter', '@wifi\n@ps'), /\nEthernet +Intel[\s\S]*\nWi-Fi +Intel\(R\) Wi-Fi 6E AX211 160MHz +15 Up/);
t('and Get-NetConnectionProfile', last('Get-NetConnectionProfile | Format-Table Name, InterfaceAlias', '@wifi\n@ps'), /office\.example Ethernet\nOffice-Staff   Wi-Fi/);
t('netsh in PowerShell', last('netsh wlan delete profile name="Office-Guest"', '@wifi\n@ps'), 'Profile "Office-Guest" is deleted from interface "Wi-Fi".');

// judging Level 4's states
const S1 = step('', '@ps\n@admin', 'Update-MpSignature\nStart-MpScan');
t('judged: signatures not updated', chk(S1, 'Start-MpScan').msg, 'Defender’s signatures haven’t been updated. `Update-MpSignature` fetches the latest.');
t('judged: no scan', chk(S1, 'Update-MpSignature').msg, 'Defender hasn’t scanned yet. `Start-MpScan -ScanType QuickScan` runs a quick scan.');
t('judged: a full scan counts as a scan', chk(S1, 'Update-MpSignature\nStart-MpScan -ScanType FullScan').ok, true);
const S2 = step('', MAL, 'Disable-NetAdapter -Name Ethernet -Confirm:$false\nDisable-ComputerRestore -Drive "C:\\"\nStart-MpScan -ScanType FullScan');
t('judged: still on the network', chk(S2, 'Disable-ComputerRestore -Drive "C:\\"\nStart-MpScan -ScanType FullScan').msg, /^The PC is still on the network\. `Disable-NetAdapter -Name Ethernet`/);
t('judged: System Restore still on', chk(S2, 'Disable-NetAdapter -Name Ethernet\ny\nStart-MpScan -ScanType FullScan').msg, /^System Restore is still on for drive C\./);
t('judged: the threat still active', chk(S2, 'Disable-NetAdapter -Name Ethernet\ny\nDisable-ComputerRestore -Drive "C:\\"').msg, 'Defender’s threat Trojan:Win32/Invoicer.A is still active. A full scan, `Start-MpScan -ScanType FullScan`, deals with it.');
t('judged: Stop-Process isn’t the cure', chk(S2, 'Disable-NetAdapter -Name Ethernet\ny\nDisable-ComputerRestore -Drive "C:\\"\nStop-Process -Name Invoice-0412.pdf').msg, /is still active/);
t('judged: dealt with too soon', chk(step('', MAL, 'Get-MpThreat'), 'Remove-MpThreat').msg, /already dealt with the threat/);
t('judged: firewall off', chk(step('', '@ps\n@admin\n@fw off Private', 'Set-NetFirewallProfile -Profile Private -Enabled True'), 'Get-NetFirewallProfile').msg, 'The firewall is still off for the Private profile. `Set-NetFirewallProfile -Profile Private -Enabled True` turns it back on.');
t('judged: still Public', chk(step('', '@ps\n@admin\n@public', 'Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private'), 'Get-NetConnectionProfile').msg, /still treats the office network as Public/);
t('judged: a rule still off', chk(step('', '@ps\n@admin\n@rdp rules off', 'Enable-NetFirewallRule -DisplayGroup "Remote Desktop"'), 'Enable-NetFirewallRule -Name RemoteDesktop-UserMode-In-TCP').msg, 'The firewall rule Remote Desktop - User Mode (UDP-In) is still off. `Enable-NetFirewallRule -DisplayGroup "Remote Desktop"` switches the whole group on.');
t('judged: Jo not in Remote Desktop Users', chk(step('', '@admin', 'net localgroup "Remote Desktop Users" Jo /add'), 'net localgroup Users').msg, 'Jo should be in the Remote Desktop Users group: `net localgroup "Remote Desktop Users" Jo /add`.');
const S3 = step('', '@ps\n@admin\n@bitlocker', 'Suspend-BitLocker -MountPoint "C:" -RebootCount 1');
t('judged: BitLocker not suspended', chk(S3, 'Get-BitLockerVolume').msg, /^BitLocker isn’t suspended/);
t('judged: suspended for good', chk(S3, 'Suspend-BitLocker -MountPoint "C:" -RebootCount 0').msg, /suspended until someone resumes it/);
t('judged: still suspended', chk(step('', '@ps\n@admin\n@bitlocker', 'Get-BitLockerVolume'), 'Suspend-BitLocker -MountPoint "C:"').msg, /still suspended, so drive C isn’t protected/);
const S4 = step('', DOM, 'Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo\nexit');
t('judged: still locked', chk(S4, 'Enter-PSSession DC01\nexit').msg, 'Jo’s domain account is still locked out. On DC01, `Unlock-ADAccount -Identity Jo` unlocks it.');
t('judged: reset as well', chk(S4, 'Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo\nSet-ADAccountPassword -Identity Jo -Reset\nNew-1234-Pear\nNew-1234-Pear\nexit').msg, 'Jo’s password was reset, and Jo still knows the old one: unlocking was all that was needed.');
t('judged: still on DC01', chk(S4, 'Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo').msg, 'You’re still in the session on DC01 at the end. `exit` comes back to OFFICE-PC14.');
const S5 = step('', DOM, 'Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset\nTemp-4417-Pear\nTemp-4417-Pear\nSet-ADUser -Identity Jo -ChangePasswordAtLogon $true\nUnlock-ADAccount Jo\nexit');
t('judged: no reset', chk(S5, 'Enter-PSSession DC01\nUnlock-ADAccount Jo\nexit').msg, /password hasn’t been reset yet/);
t('judged: no change at sign-in', chk(S5, 'Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset\nTemp-4417-Pear\nTemp-4417-Pear\nUnlock-ADAccount Jo\nexit').msg, /should have to choose a new password at the next sign-in/);
t('judged: the right answer', chk(S5, 'Enter-PSSession DC01\nUnlock-ADAccount Jo\nSet-ADAccountPassword Jo -Reset\nTemp-4417-Pear\nTemp-4417-Pear\nSet-ADUser Jo -ChangePasswordAtLogon $true\nExit-PSSession').ok, true);
t('judged: a Wi-Fi profile kept', chk(step('', '@admin\n@wifi', 'netsh wlan delete profile name="Office-Guest"'), 'netsh wlan show profiles').msg, 'The PC still remembers the Wi-Fi network Office-Guest. `netsh wlan delete profile name="Office-Guest"` makes it forget.');
t('judged: the wrong profile deleted', chk(step('', '@admin\n@wifi', 'netsh wlan delete profile name="Office-Guest"'), 'netsh wlan delete profile name="Office-Guest"\nnetsh wlan delete profile name="Office-Staff"').msg, /profile for Office-Staff has been deleted/);
t('judged: System Restore left off', chk(step('', MAL, 'Disable-ComputerRestore -Drive "C:\\"\nEnable-ComputerRestore -Drive "C:\\"'), 'Disable-ComputerRestore -Drive "C:\\"').msg, /^System Restore is still off\./);

// the help sheet names the new commands
t('help: Defender', W.help('Get-MpComputerStatus\nUpdate-MpSignature', '@ps').join('\n'), /Microsoft Defender’s state[\s\S]*latest signatures/);
t('help: manage-bde and dsregcmd', W.help('manage-bde -status C:\nmanage-bde -protectors -get C:\ndsregcmd /status', '@admin\n@bitlocker').join('\n'), /BitLocker’s state[\s\S]*key protectors[\s\S]*joined to a domain/);
t('help: on DC01', W.help('Enter-PSSession DC01\nUnlock-ADAccount Jo\nexit', DOM).join('\n'), /run commands on another PC[\s\S]*unlock a domain account/);
t('Get-Help knows them', last('Get-Help Get-MpComputerStatus', '@ps'), /Gets the status of antimalware software on the computer\./);
t('Get-Command -Noun Mp*', last('Get-Command -Noun MpThreat*', '@ps'), /Function +Get-MpThreat +1\.0 +Defender\nFunction +Get-MpThreatDetection/);

console.log(n + ' tests, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
