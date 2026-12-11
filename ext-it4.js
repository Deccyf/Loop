/* IT support, Level 4 (units it13 to it16): security, sign-in and support at a distance, on the same practice PC as Levels 1 to 3.
   Malware and Microsoft Defender (Get-MpComputerStatus, Update-MpSignature, Start-MpScan, Get-MpThreat, Defender's own log) and the
   order of removal; the firewall (Get-NetFirewallProfile, Get-NetConnectionProfile) and BitLocker (manage-bde, Get-BitLockerVolume,
   Suspend-BitLocker); a domain (dsregcmd /status, net user /domain, and Enter-PSSession to DC01 for the Active Directory cmdlets); and
   support at a distance (Remote Desktop's group and firewall rules, Quick Assist, PowerShell remoting) and on the move (netsh wlan, MDM).
   Level 4 adds to the setup: @malware (a trojan in Sam's Downloads that Defender couldn't finish removing), @fw off PROFILE, @public (the
   office network taken for a public one), @bitlocker (drive C encrypted, with a TPM and a recovery password), @domain [NAME locked] (the
   office's domain, office.example, run by DC01), @entra (joined to Microsoft Entra ID), @rdp [rules off] (Remote Desktop switched on,
   and its firewall rules off), @wifi (a Wi-Fi card, with two saved networks).
   Judging is as before, and now also covers Defender's threats, updates and scans, System Restore, the firewall's profiles, the network's
   category, Remote Desktop's rules, BitLocker's suspension, domain accounts, Wi-Fi profiles, and whether the window ends on DC01. */
var IT4_MAL = '@ps\n@admin\n@malware';
var IT4_CLEAN = IT4_MAL + '\npowershell\nDisable-NetAdapter -Name Ethernet -Confirm:$false\nDisable-ComputerRestore -Drive "C:\\"\nStart-MpScan -ScanType FullScan\nexit';
var IT4_FW = '@ps\n@admin\n@fw off Private';
var IT4_BLPS = '@ps\n@admin\n@bitlocker';
var IT4_LOCK = '@domain Jo locked\n@ps\n@admin';
var IT4_RDP = '@ps\n@admin\n@rdp rules off';
var IT4_DLOG = 'Get-WinEvent -LogName "Microsoft-Windows-Windows Defender/Operational" -MaxEvents 2';
var IT4_M1 = 'Get-MpThreat\n' + IT4_DLOG;
var IT4_M2 = IT4_M1 + '\nDisable-NetAdapter -Name Ethernet\nY\nDisable-ComputerRestore -Drive "C:\\"';
var IT4_FWT = 'Get-NetFirewallProfile | Format-Table Name, Enabled';
var IT4_F1 = IT4_FWT + '\nSet-NetFirewallProfile -Profile Private -Enabled True\n' + IT4_FWT;
var IT4_F2 = IT4_F1 + '\nGet-BitLockerVolume\nmanage-bde -protectors -get C:';
var IT4_4740 = 'Get-WinEvent -FilterHashtable @{LogName=\'Security\'; Id=4740} -MaxEvents 1 | Format-List TimeCreated, Message';
var IT4_D2 = 'net user Jo /domain\nEnter-PSSession DC01\n' + IT4_4740;
var IT4_RDT = 'Get-NetFirewallRule -DisplayGroup "Remote Desktop" | Format-Table DisplayName, Enabled';
var IT4_R1 = 'Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusSignatureAge\n' + IT4_FWT;
var IT4_R2 = IT4_R1 + '\nEnable-NetFirewallRule -DisplayGroup "Remote Desktop"\nnet localgroup "Remote Desktop Users" Jo /add';
COURSE_IT.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'it13', title: 'Malware and Microsoft Defender',
    lessons: [
      {
        id: 'it13l1', title: 'Microsoft Defender', blurb: 'The signs of malware, Defender’s state, and a scan',
        steps: [
          { t: 'learn', h: 'Malware, and its signs',
            md: 'Malware is any program written to do harm: a virus that spreads by itself, a trojan dressed up as something useful, ransomware that scrambles files and asks for money, spyware that watches and reports back.\n\nThe signs are often small at first: pop-ups, a browser that goes to pages nobody asked for, a slow PC, a program nobody installed, security software switched off or out of date, files that won’t open or have new names, and friends receiving emails that were never sent. Each can have another cause, so look before deciding.' },
          { t: 'choice', q: 'Which of these most strongly suggests malware?',
            opts: ['Windows Security says protection was switched off, and nobody did it', 'The PC is slow on the morning after a large Windows update', 'A website asks Sam to accept its cookies on a first visit', 'The printer prints one page of odd symbols, once'], a: 0,
            why: 'Malware often switches protection off so that it can stay. The others have everyday causes.' },
          { t: 'learn', h: 'Defender’s state: Get-MpComputerStatus',
            md: 'Windows 11 comes with Microsoft Defender Antivirus. `Get-MpComputerStatus` reports on it: whether its service is running (`AMServiceEnabled`), whether antivirus is on, and whether real-time protection is checking files as they’re opened.\n\nOn its own it lists over thirty properties, so pick the ones you want with `Select-Object`.',
            setup: '@ps', code: 'Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled, RealTimeProtectionEnabled' },
          { t: 'learn', h: 'How old are the signatures?',
            md: 'Defender recognises malware by its signatures, which Microsoft publishes often and Windows Update fetches. `AntivirusSignatureAge` is how many days old they are: 1 here.\n\nOld signatures on a PC that’s online every day mean something is stopping the updates, which is a sign worth following up.',
            setup: '@ps', code: 'Get-MpComputerStatus | Format-List AntivirusSignatureVersion, AntivirusSignatureLastUpdated, AntivirusSignatureAge' },
          { t: 'learn', h: 'Updating: Update-MpSignature',
            md: '`Update-MpSignature` fetches the latest signatures now, rather than waiting. It prints nothing when it works: the version changes, and the age drops to 0.',
            setup: '@ps\n@admin', code: 'Update-MpSignature\nGet-MpComputerStatus | Format-List AntivirusSignatureVersion, AntivirusSignatureAge' },
          { t: 'learn', h: 'Scanning: Start-MpScan',
            md: '`Start-MpScan -ScanType QuickScan` looks where malware is set up to start with Windows: the startup folders and parts of the registry, and the programs running. `FullScan` checks every file, and on a real PC can take hours. Both print nothing, and the practice PC’s scans take no time.',
            setup: '@ps\n@admin', code: 'Start-MpScan -ScanType QuickScan\nGet-MpComputerStatus | Format-List QuickScanEndTime, QuickScanAge' },
          { t: 'learn', h: 'What Defender found: Get-MpThreat',
            md: '`Get-MpThreat` lists the threats Defender knows of on this PC. A threat’s name follows Microsoft’s pattern: what it is (Trojan), the platform (Win32), then the family and the variant. This one’s family is the practice PC’s own, made up.\n\n`IsActive : True` means it’s still on the PC, and `DidThreatExecute : True` that it has already run. The file is in Sam’s Downloads folder.',
            setup: IT4_MAL, code: 'Get-MpThreat' },
          { t: 'choice', q: 'Get-MpThreat shows `IsActive : True` and `DidThreatExecute : True`. What does that tell you?',
            opts: ['The malware is still on the PC, and it has already run', 'Defender caught it before it ran, and removed it', 'The malware is only in an email, not yet on the PC', 'Real-time protection has been switched off on this PC'], a: 0,
            why: 'Active means it’s still there. It has run, so treat everything it could reach as suspect until the PC is clean.' },
          { t: 'blank', q: 'Scan every file on the PC', code: `Start-MpScan -ScanType ___`, gaps: ['FullScan'],
            opts: ['FullScan', 'QuickScan', 'CustomScan', 'DeepScan'],
            why: '`QuickScan` looks where malware starts from, and `CustomScan` the folders named with `-ScanPath`. There’s no DeepScan.' },
          { t: 'code', q: 'Show whether Defender’s real-time protection is on, and how old its signatures are, as a table of RealTimeProtectionEnabled and AntivirusSignatureAge. Update the signatures, run a quick scan, then show the same table again.', starter: ``, setup: '@ps\n@admin', show: true,
            hint: '`Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusSignatureAge`, then `Update-MpSignature`, `Start-MpScan -ScanType QuickScan`, and the first command again.',
            sol: 'Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusSignatureAge\nUpdate-MpSignature\nStart-MpScan -ScanType QuickScan\nGet-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusSignatureAge' }
        ]
      },
      {
        id: 'it13l2', title: 'Removing malware, in order', blurb: 'From the first sign to a clean PC, and a word with the user',
        steps: [
          { t: 'learn', h: 'An order that works', fig: 'it-mal',
            md: 'Removing malware in the wrong order lets it spread, or come back. Support teams follow an order like the one CompTIA teaches, here in our own words:\n\n1. Find out: confirm that the signs are malware.\n2. Quarantine: take the PC off the network.\n3. Switch System Restore off.\n4. Remediate: update the anti-malware, then scan and remove, from outside Windows if need be. If it won’t go, wipe the drive and reinstall.\n5. Schedule scans, and run the updates.\n6. Switch System Restore back on, and make a restore point.\n7. Teach the user.' },
          { t: 'order', q: 'Put the steps in order.',
            lines: ['Find out what it is', 'Quarantine the PC', 'Switch System Restore off', 'Update, scan and remove', 'Schedule scans and updates', 'System Restore on, new restore point', 'Teach the user'],
            why: 'Cut it off before it can spread, clean it, then put back what you switched off. Teaching comes last, once you know how it got in.' },
          { t: 'learn', h: 'Find out: each detection',
            md: '`Get-MpThreatDetection` lists each time Defender caught something, and what happened. `ActionSuccess : False` means Defender couldn’t finish dealing with it: here the program was running, and its file was in use. `AdditionalActionsBitMask : 4` is Defender asking for a full scan.',
            setup: IT4_MAL, code: 'Get-MpThreatDetection | Format-List ThreatID, ActionSuccess, AdditionalActionsBitMask, Resources' },
          { t: 'learn', h: 'Defender’s own log',
            md: 'Defender keeps an event log of its own, under Applications and Services Logs in Event Viewer. Event 1116 means it detected something, 1117 that it dealt with it, and 1118 that it tried and failed. Here: detected at 08:47, and the clean-up failed a second later. Its name has spaces, so it goes in quotes.',
            setup: IT4_MAL, code: IT4_DLOG },
          { t: 'learn', h: 'Quarantine: off the network',
            md: 'Malware on one PC can spread to others, or send out what it finds. Taking the PC off the network stops both: pull the cable, switch Wi-Fi off, or disable the adapter, as in Level 2. Keep it off until it’s clean.',
            setup: IT4_MAL, code: 'Disable-NetAdapter -Name Ethernet\nY\nGet-NetAdapter' },
          { t: 'learn', h: 'System Restore off',
            md: 'Malware can be saved in a restore point, and come back when someone restores the PC to it. `Disable-ComputerRestore` switches System Restore off for a drive, which deletes the drive’s restore points: the list is empty now.',
            setup: IT4_MAL, code: 'Disable-ComputerRestore -Drive "C:\\"\nGet-ComputerRestorePoint' },
          { t: 'learn', h: 'Remediate: a full scan',
            md: 'Defender asked for a full scan: it ends the program, and takes the file away into quarantine. `Remove-MpThreat` does the same for every active threat.\n\nSome malware hides from scans that run inside Windows. Microsoft Defender Offline restarts the PC and scans before Windows starts, which takes about 15 minutes. If nothing gets rid of it, wipe the drive and reinstall Windows.',
            setup: IT4_MAL, code: 'Start-MpScan -ScanType FullScan\nGet-MpThreat | Format-List ThreatName, IsActive' },
          { t: 'learn', h: 'Putting it back',
            md: 'Once it’s clean, switch System Restore back on and make a restore point, so there’s a clean one to go back to. Put the PC back on the network, and update Defender. Then the last step: tell the user what happened, and how it got in.',
            setup: IT4_CLEAN, code: 'Enable-ComputerRestore -Drive "C:\\"\nCheckpoint-Computer -Description "After malware removal"\nEnable-NetAdapter -Name Ethernet\nUpdate-MpSignature' },
          { t: 'choice', q: 'Sam opened an email attachment called Invoice-0412.pdf.exe. What’s the most useful thing to tell Sam?',
            opts: ['A name ending .exe is a program, whatever comes before it', 'Never open an attachment from anyone, ever again', 'Defender will catch anything like this from now on', 'It was Sam’s fault, and IT will be watching closely'], a: 0,
            why: 'File Explorer hides the endings of known file types unless told not to, so this one may have looked like Invoice-0412.pdf. Explain how to spot it, kindly: people who feel blamed stop reporting things.' },
          { t: 'code', q: 'Defender found malware on Sam’s PC and couldn’t finish removing it. In this administrator’s PowerShell, take the PC off the network, switch System Restore off for drive C, run a full scan, and show the threat’s name and whether it’s active.', starter: ``, setup: IT4_MAL, show: true,
            hint: '`Disable-NetAdapter -Name Ethernet` and `Y`, `Disable-ComputerRestore -Drive "C:\\"`, `Start-MpScan -ScanType FullScan`, then `Get-MpThreat | Format-List ThreatName, IsActive`.',
            sol: 'Disable-NetAdapter -Name Ethernet\nY\nDisable-ComputerRestore -Drive "C:\\"\nStart-MpScan -ScanType FullScan\nGet-MpThreat | Format-List ThreatName, IsActive' }
        ]
      },
      {
        id: 'it13l3', title: 'Build: an invoice that wasn’t', blurb: 'Three stages: find out, cut it off, clean up', build: true,
        steps: [
          { t: 'learn', h: 'Pop-ups all morning',
            md: 'Sam rings: pop-ups all morning, and the PC is crawling. Sam opened an invoice that came by email, and clicked away a warning from Windows Security.\n\nWork through it in order, in an administrator’s PowerShell. This build has three stages, and your commands carry over.',
            setup: IT4_MAL, code: 'Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled' },
          { t: 'code', setup: IT4_MAL, show: 'all', q: 'Stage 1. Find out: show what Defender knows of the threat with Get-MpThreat, then the two newest events in Defender’s own log.', starter: ``,
            nudge: 'One cmdlet lists the threats. Get-WinEvent reads a log by its name, in quotes because the name has spaces.',
            hint: '`Get-MpThreat`, then `' + IT4_DLOG + '`.',
            sol: IT4_M1 },
          { t: 'code', setup: IT4_MAL, carry: true, q: 'Stage 2. It’s real, and still active. Quarantine the PC by disabling its adapter, and switch System Restore off for drive C.',
            starter: IT4_M1 + '\n',
            nudge: 'Off the network first, so it can’t spread. Then System Restore, so it can’t hide in a restore point.',
            hint: '`Disable-NetAdapter -Name Ethernet`, `Y`, then `Disable-ComputerRestore -Drive "C:\\"`.',
            sol: IT4_M2 },
          { t: 'code', setup: IT4_MAL, carry: true, q: 'Stage 3. Clean up and put things back: run a full scan, switch System Restore back on, and make a restore point called After malware removal. Then put the PC back on the network, and update Defender.',
            starter: IT4_M2 + '\n',
            nudge: 'A full scan, then the opposite of each thing you switched off. Defender can only fetch its update once the PC is back online.',
            hint: '`Start-MpScan -ScanType FullScan`, `Enable-ComputerRestore -Drive "C:\\"`, `Checkpoint-Computer -Description "After malware removal"`, `Enable-NetAdapter -Name Ethernet`, then `Update-MpSignature`.',
            sol: IT4_M2 + '\nStart-MpScan -ScanType FullScan\nEnable-ComputerRestore -Drive "C:\\"\nCheckpoint-Computer -Description "After malware removal"\nEnable-NetAdapter -Name Ethernet\nUpdate-MpSignature',
            why: 'Found out, cut off, cleaned, and everything put back that was switched off. The last step is Sam’s: how an invoice that was really a program got in, and what to look for next time.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'it14', title: 'The firewall and BitLocker',
    lessons: [
      {
        id: 'it14l1', title: 'The firewall', blurb: 'Profiles, a network’s category, and switching it back on',
        steps: [
          { t: 'learn', h: 'Traffic in, and traffic out',
            md: 'A firewall decides which network traffic may come in and go out. Windows has its own, Windows Firewall, on from the start. Unless a rule says otherwise, it blocks traffic coming in that nothing on the PC asked for, and lets out what the PC sends.\n\nIt keeps three sets of settings, called profiles: Domain, used by itself where the PC finds its organisation’s domain controller; Private, for a network you trust, such as the office or home; and Public, the strictest, for anywhere else.' },
          { t: 'learn', h: 'Which network is which: Get-NetConnectionProfile',
            md: 'Windows puts every network the PC joins into a category, and the category chooses the profile. A network Windows doesn’t know starts as Public.\n\n`NetworkCategory : Private` here: the office network is trusted, so other PCs can find this one, and sharing works.',
            setup: '@ps', code: 'Get-NetConnectionProfile' },
          { t: 'learn', h: 'Is it on? Get-NetFirewallProfile',
            md: '`Get-NetFirewallProfile` lists the three profiles, each with a long list of settings. A table of Name and Enabled answers the first question: is the firewall on?',
            setup: '@ps', code: IT4_FWT },
          { t: 'choice', q: 'A laptop joins the Wi-Fi in a café. Which category should that network be?',
            opts: ['Public, so that nothing else there can reach the laptop', 'Private, so that the laptop works just as it does at work', 'Domain, because the laptop belongs to the business', 'None: a café’s Wi-Fi password already protects it'], a: 0,
            why: 'A network you don’t control is Public. Domain is never chosen by hand: Windows uses it only where it finds the organisation’s domain controller.' },
          { t: 'learn', h: 'Switched off', oops: true,
            md: 'Here the Private profile is off, and Private is the office’s. Someone switched it off to make a program work, and forgot. That leaves the PC open to anything on the network, including another PC with malware on it.\n\nSwitching the firewall off is never the fix. A program that needs to be reached needs a rule that lets in just that.',
            setup: IT4_FW, code: IT4_FWT },
          { t: 'learn', h: 'Back on: Set-NetFirewallProfile',
            md: '`Set-NetFirewallProfile` changes a profile, from an administrator’s PowerShell. `-Enabled True` switches it on, and like most changes it prints nothing.',
            setup: IT4_FW, code: 'Set-NetFirewallProfile -Profile Private -Enabled True\n' + IT4_FWT },
          { t: 'learn', h: 'The wrong category',
            md: 'If the office network ends up as Public, the firewall is at its strictest there: other PCs can’t find this one, and its shares stop working. An administrator can put that right with `Set-NetConnectionProfile`, for a network you trust.',
            setup: '@ps\n@admin\n@public', code: 'Get-NetConnectionProfile\nSet-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private' },
          { t: 'blank', q: 'Switch the firewall back on for the office’s profile', code: `Set-NetFirewallProfile -Profile Private -Enabled ___`, gaps: ['True'],
            opts: ['True', 'On', 'Yes', '1'],
            why: '`-Enabled` takes True, False or NotConfigured.' },
          { t: 'code', q: 'The firewall has been switched off on Sam’s PC. In this administrator’s PowerShell, show the profiles as a table of Name and Enabled, switch back on the one that’s off, and show the table again.', starter: ``, setup: IT4_FW, show: true,
            hint: '`' + IT4_FWT + '`, then `Set-NetFirewallProfile -Profile Private -Enabled True`, then the table again.',
            sol: IT4_F1 }
        ]
      },
      {
        id: 'it14l2', title: 'BitLocker', blurb: 'An encrypted drive, its recovery key, and a firmware update',
        steps: [
          { t: 'learn', h: 'A drive nobody else can read',
            md: 'BitLocker encrypts a whole drive. If a laptop is stolen, or a drive is taken out and plugged into another PC, all anyone sees is scrambled data. BitLocker comes with Windows 11 Pro, and many new PCs switch on a version of it, device encryption, by themselves.\n\nAt start-up the PC’s TPM, a security chip, unlocks the drive by itself, as long as nothing about how the PC starts has changed. Nobody types anything.' },
          { t: 'learn', h: 'Its state: manage-bde -status',
            md: '`manage-bde` is BitLocker’s command-line tool, for an administrator’s Command Prompt. `Protection Status: Protection On` is the line that matters. `Used Space Only Encrypted` means BitLocker encrypted the parts of the drive in use when it was switched on, and encrypts everything written since.',
            setup: '@admin\n@bitlocker', code: 'manage-bde -status C:' },
          { t: 'choice', q: 'manage-bde says `Protection Off` on a laptop that’s about to leave the office. What does it mean?',
            opts: ['BitLocker isn’t protecting it, so the drive could be read', 'The drive is encrypted, and only its owner can open it', 'Windows will ask for the recovery key at the next start', 'The laptop has no TPM chip, so it can’t be encrypted'], a: 0,
            why: 'Off means never switched on, or suspended. Either way the drive isn’t protected now, so the laptop isn’t ready to leave.' },
          { t: 'learn', h: 'The recovery key',
            md: 'Sometimes the TPM won’t unlock the drive: after a firmware update, a hardware change, or with the drive in another PC. Then the PC asks for the recovery key: 48 digits, in eight groups of six.\n\n`-protectors -get` lists the ways this drive can be unlocked: the TPM, and the Numerical Password, which is the recovery key. Its ID is shown on the recovery screen, so that you can find the right key.',
            setup: '@admin\n@bitlocker', code: 'manage-bde -protectors -get C:' },
          { t: 'learn', h: 'Where the key is kept',
            md: 'A recovery key is only useful if it’s kept somewhere else. A PC signed in with a Microsoft account can save it to that account. In a business it goes to Microsoft Entra ID or Active Directory, automatically once policy says so, where the help desk finds it by the PC’s name or the key’s ID. A printout in a locked drawer suits a small office.\n\nNever keep it on the PC itself, or in the laptop bag.' },
          { t: 'choice', q: 'Jo rings: the laptop is asking for a BitLocker recovery key. What do you do first?',
            opts: ['Check it’s really Jo, then ask for the key ID on the screen', 'Read out the recovery key, as Jo needs it straight away', 'Tell Jo to keep restarting until the screen goes away', 'Ask Jo to bring the laptop in, so that you can wipe it'], a: 0,
            why: 'The key unlocks everything on the drive, so check who’s asking first, as for a password. The ID finds the right key. Then ask what changed, because something made the TPM refuse.' },
          { t: 'learn', h: 'From PowerShell: Get-BitLockerVolume',
            md: '`Get-BitLockerVolume` gives the same facts as an object, in an administrator’s PowerShell: the drive, its state, how much is encrypted, its key protectors, and `ProtectionStatus`.',
            setup: IT4_BLPS, code: 'Get-BitLockerVolume' },
          { t: 'learn', h: 'Before a firmware update',
            md: 'A BIOS or firmware update changes what the TPM checks at start-up, so afterwards the PC would ask for the recovery key. Microsoft’s advice is to suspend BitLocker first. `Suspend-BitLocker` leaves the drive encrypted, but stops protecting it until the number of restarts in `-RebootCount` has passed. With 1, protection comes back by itself after the next restart.',
            setup: IT4_BLPS, code: 'Suspend-BitLocker -MountPoint "C:" -RebootCount 1\nRestart-Computer\nGet-BitLockerVolume' },
          { t: 'blank', q: 'Suspend BitLocker until the next restart', code: `Suspend-BitLocker -MountPoint "C:" -RebootCount ___`, gaps: ['1'],
            opts: ['1', '0', '-1', '24'],
            why: '`-RebootCount 0` would leave it suspended until someone runs `Resume-BitLocker`, which is easy to forget.' },
          { t: 'code', q: 'A firmware update for Sam’s PC is waiting. In this administrator’s Command Prompt, show BitLocker’s state for drive C, then its key protectors, for the ticket. Then start PowerShell, and suspend BitLocker for one restart.', starter: ``, setup: '@admin\n@bitlocker', show: true,
            hint: '`manage-bde -status C:`, `manage-bde -protectors -get C:`, `powershell`, then `Suspend-BitLocker -MountPoint "C:" -RebootCount 1`.',
            sol: 'manage-bde -status C:\nmanage-bde -protectors -get C:\npowershell\nSuspend-BitLocker -MountPoint "C:" -RebootCount 1' }
        ]
      },
      {
        id: 'it14l3', title: 'Build: before the firmware update', blurb: 'Three stages: the firewall, the key, and a safe restart', build: true,
        steps: [
          { t: 'learn', h: 'A firmware update, and a check',
            md: 'A firmware update is due for Sam’s PC. Before it goes on, check the PC’s defences, put the recovery key’s ID on record, and make sure the update won’t lock Sam out.\n\nThree stages, in an administrator’s PowerShell. Your commands carry over.',
            setup: IT4_BLPS + '\n@fw off Private', code: 'Get-NetConnectionProfile' },
          { t: 'code', setup: IT4_BLPS + '\n@fw off Private', show: true, q: 'Stage 1. The firewall: show its profiles as a table of Name and Enabled, switch back on any that’s off, and show the table again.', starter: ``,
            nudge: 'A table of two properties shows which is off. `Set-NetFirewallProfile` switches it on, by its name.',
            hint: '`' + IT4_FWT + '`, `Set-NetFirewallProfile -Profile Private -Enabled True`, then the table again.',
            sol: IT4_F1 },
          { t: 'code', setup: IT4_BLPS + '\n@fw off Private', carry: true, show: true, q: 'Stage 2. BitLocker: show the volume with Get-BitLockerVolume, then its key protectors with manage-bde, so that the recovery key’s ID goes in the ticket.',
            starter: IT4_F1 + '\n',
            nudge: 'A cmdlet for the volume, then BitLocker’s own tool, which runs in PowerShell too.',
            hint: '`Get-BitLockerVolume`, then `manage-bde -protectors -get C:`.',
            sol: IT4_F2 },
          { t: 'code', setup: IT4_BLPS + '\n@fw off Private', carry: true, show: true, q: 'Stage 3. Suspend BitLocker for one restart. Then restart, as the firmware update will, and show the volume again, to prove that protection came back by itself.',
            starter: IT4_F2 + '\n',
            nudge: '`-RebootCount 1` brings protection back after one restart, with nothing to remember.',
            hint: '`Suspend-BitLocker -MountPoint "C:" -RebootCount 1`, `Restart-Computer`, then `Get-BitLockerVolume`.',
            sol: IT4_F2 + '\nSuspend-BitLocker -MountPoint "C:" -RebootCount 1\nRestart-Computer\nGet-BitLockerVolume',
            why: 'The firewall back on, the key’s ID on record, and BitLocker suspended for exactly the restart that needed it. If the PC asks for the key anyway, the ID in the ticket finds it.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'it15', title: 'Domains and sign-in',
    lessons: [
      {
        id: 'it15l1', title: 'A PC in a domain', blurb: 'What a domain controller does, and how a PC is joined',
        steps: [
          { t: 'learn', h: 'One sign-in for the whole office', fig: 'it-dc',
            md: 'In a workgroup, as OFFICE-PC14 has been so far, each PC keeps its own accounts. Most businesses with more than a few PCs use a domain instead: one directory of accounts and PCs, Active Directory, kept on servers called domain controllers.\n\nA domain controller checks every sign-in, hands out Group Policy, and answers DNS for the domain. Sam’s one account works on any PC in the domain, and a change, such as a new password, applies everywhere at once.' },
          { t: 'learn', h: 'Signed in to a domain',
            md: 'Here the office has a domain, office.example, run by a domain controller called DC01. `whoami` now starts with the domain’s short name, office, rather than the PC’s, `systeminfo` names the domain, and `%LOGONSERVER%` is the domain controller that checked Sam’s sign-in.',
            setup: '@domain', code: 'whoami\nsysteminfo | find "Domain"\necho %LOGONSERVER%' },
          { t: 'learn', h: 'How is it joined? dsregcmd /status',
            md: '`dsregcmd /status` reports how the PC is joined. `DomainJoined : YES`, with `DomainName : OFFICE`, is a domain. `AzureAdJoined` is for Microsoft Entra ID, the directory in Microsoft’s cloud, once called Azure AD. A PC joined to both is called hybrid.',
            setup: '@domain', code: 'dsregcmd /status' },
          { t: 'learn', h: 'Joined to Entra ID',
            md: 'Many businesses have no servers in the office at all. Their PCs join Microsoft Entra ID, and people sign in with the work accounts they use for Microsoft 365. Here `AzureAdJoined : YES`, and Tenant Details names the organisation. `MdmUrl` is where the PC enrols for device management, which Unit 16 comes back to.',
            setup: '@entra', code: 'dsregcmd /status' },
          { t: 'choice', q: 'dsregcmd says `AzureAdJoined : YES` and `DomainJoined : YES`. What is the PC?',
            opts: ['Hybrid: joined to the domain and to Entra ID', 'Broken: a PC can only be joined to one directory', 'A personal PC that has a work account added', 'Joined to Entra ID, with no domain controller'], a: 0,
            why: 'Hybrid is common while a business moves from its own servers to the cloud: the PC belongs to both.' },
          { t: 'learn', h: 'Policy from the domain',
            md: 'In a domain, Group Policy comes from the domain controller, and `gpresult /r` names each policy that applied and where it came from. Here the computer gets Office PCs and the Default Domain Policy, and the user gets Office staff. `gpupdate /force` fetches them again, as in Level 3.',
            setup: '@domain\n@admin', code: 'gpresult /r' },
          { t: 'learn', h: 'A domain account, from any PC',
            md: '`/domain` asks the domain controller instead of this PC. Jo’s domain account is locked out: too many wrong passwords, counted by the domain, so it’s locked on every PC at once.',
            setup: '@domain Jo locked', code: 'net user Jo /domain' },
          { t: 'blank', q: 'Look at Jo’s account on the domain controller, not on this PC', code: `net user Jo ___`, gaps: ['/domain'],
            opts: ['/domain', '/server', '/dc', '/all'],
            why: 'Without `/domain`, `net user` looks only at this PC’s own accounts.' },
          { t: 'code', q: 'Sam’s PC is now in the office’s domain. Show who you’re signed in as, the line of systeminfo that names the domain, and how the PC is joined, with dsregcmd.', starter: ``, setup: '@domain', show: 'all',
            hint: '`whoami`, `systeminfo | find "Domain"`, then `dsregcmd /status`.',
            sol: 'whoami\nsysteminfo | find "Domain"\ndsregcmd /status' }
        ]
      },
      {
        id: 'it15l2', title: 'Lock-outs and resets, done properly', blurb: 'Who’s asking, why it locked, and the right fix',
        steps: [
          { t: 'learn', h: 'Check first, every time',
            md: 'Level 1’s rule still holds: before unlocking an account or resetting a password, make sure the person asking is who they say they are, the way the organisation sets out. A domain account opens far more than one PC, so it matters more.\n\nThen ask the right question: does Jo remember the password? If so, unlock the account and change nothing else. Reset only a password that’s forgotten, or that someone else may know.' },
          { t: 'learn', h: 'A session on the domain controller',
            md: 'Domain accounts are looked after on a domain controller. `Enter-PSSession` opens a PowerShell session on another PC: the prompt starts `[DC01]:`, and every command runs there until `exit`. It needs an administrator, and Unit 16 says more about how it works.',
            setup: IT4_LOCK, code: 'Enter-PSSession DC01\nhostname\nexit' },
          { t: 'learn', h: 'Is it locked? Get-ADUser',
            md: 'A domain controller has the ActiveDirectory module, and `Get-ADUser` shows an account. A few properties come back unless you ask for more: `-Properties LockedOut` adds that one. `Search-ADAccount -LockedOut` lists every account that’s locked out.',
            setup: IT4_LOCK, code: 'Enter-PSSession DC01\nGet-ADUser Jo -Properties LockedOut' },
          { t: 'learn', h: 'Why did it lock?',
            md: 'A domain controller writes event 4740 to its Security log at every lock-out, naming the Caller Computer Name the bad passwords came from. Here it’s RECEPTION-PC, where Jo signed in last week. Something there still has Jo’s old password, such as a mapped drive, and keeps trying it.\n\nUnlocking alone won’t last: the cause has to go too.',
            setup: IT4_LOCK, code: 'Enter-PSSession DC01\n' + IT4_4740 },
          { t: 'choice', q: 'Jo is locked out again, the third morning running, and remembers the password. What fixes it for good?',
            opts: ['Unlock it, then remove the old password kept on RECEPTION-PC', 'Reset Jo’s password every morning until it stops happening', 'Switch the domain’s lock-out off, so it can’t happen again', 'Give Jo a second account to use while the first is locked'], a: 0,
            why: 'The lock-outs come from RECEPTION-PC, so that’s where the fix is. Switching lock-outs off would help anyone guessing passwords.' },
          { t: 'learn', h: 'Unlocking: Unlock-ADAccount',
            md: '`Unlock-ADAccount` unlocks the account, and prints nothing. The password stays as it was, so Jo signs in as usual.',
            setup: IT4_LOCK, code: 'Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo\nGet-ADUser Jo -Properties LockedOut | Format-List Name, LockedOut\nexit' },
          { t: 'learn', h: 'A forgotten password',
            md: 'When Jo has forgotten it, `Set-ADAccountPassword -Reset` sets a new one. It asks twice, and shows a star for each letter, never the password. `Set-ADUser -ChangePasswordAtLogon $true` makes Jo choose a new one at the next sign-in, as `/logonpasswordchg:yes` did in Level 1.\n\nA reset doesn’t unlock the account: if it’s locked, unlock it too.',
            setup: IT4_LOCK, code: 'Enter-PSSession DC01\nSet-ADAccountPassword -Identity Jo -Reset\nTemp-4417-Pear\nTemp-4417-Pear\nSet-ADUser -Identity Jo -ChangePasswordAtLogon $true\nexit' },
          { t: 'blank', q: 'Unlock Jo’s domain account, on DC01', code: `___ -Identity Jo`, gaps: ['Unlock-ADAccount'],
            opts: ['Unlock-ADAccount', 'Enable-ADAccount', 'Set-ADUser', 'Reset-ADAccount'],
            why: '`Enable-ADAccount` switches on an account that was disabled, which isn’t the same as locked out.' },
          { t: 'code', q: 'Jo is locked out, and remembers the password. You’ve checked it’s Jo. From this administrator’s PowerShell, open a session on DC01, unlock Jo’s account, show the account with its LockedOut property, and come back to OFFICE-PC14.', starter: ``, setup: IT4_LOCK, show: 'all',
            hint: '`Enter-PSSession DC01`, `Unlock-ADAccount -Identity Jo`, `Get-ADUser Jo -Properties LockedOut`, then `exit`.',
            sol: 'Enter-PSSession DC01\nUnlock-ADAccount -Identity Jo\nGet-ADUser Jo -Properties LockedOut\nexit' }
        ]
      },
      {
        id: 'it15l3', title: 'Build: locked out every morning', blurb: 'Three stages: look, find the cause, unlock', build: true,
        steps: [
          { t: 'learn', h: 'The third morning running',
            md: 'Jo rings, for the third morning running: “I’m locked out again, and I know my password.” You’ve called Jo back on the number in the staff list, so it’s Jo. You’re at OFFICE-PC14, in an administrator’s PowerShell, and the office has a domain.\n\nThree stages, and your commands carry over.',
            setup: IT4_LOCK, code: 'whoami' },
          { t: 'code', setup: IT4_LOCK, show: true, q: 'Stage 1. Look: show Jo’s account as the domain controller sees it, with net user.', starter: ``,
            nudge: '`net user` and the name, with the switch that asks the domain controller.',
            hint: '`net user Jo /domain`.',
            sol: 'net user Jo /domain' },
          { t: 'code', setup: IT4_LOCK, carry: true, show: true, q: 'Stage 2. Open a session on DC01, and find the cause: the newest lock-out event, 4740, in its Security log, with its time and whole message.',
            starter: 'net user Jo /domain\n',
            nudge: 'A session first. Then a filter on the Security log by Id, one event, and a list to show the message whole.',
            hint: '`Enter-PSSession DC01`, then `' + IT4_4740 + '`.',
            sol: IT4_D2 },
          { t: 'code', setup: IT4_LOCK, carry: true, q: 'Stage 3. Jo remembers the password, so unlock the account and change nothing else. Check its LockedOut property with Get-ADUser, then come back to OFFICE-PC14.',
            starter: IT4_D2 + '\n',
            nudge: 'Unlocking leaves the password alone. `exit` ends the session on DC01.',
            hint: '`Unlock-ADAccount -Identity Jo`, `Get-ADUser Jo -Properties LockedOut`, then `exit`.',
            sol: IT4_D2 + '\nUnlock-ADAccount -Identity Jo\nGet-ADUser Jo -Properties LockedOut\nexit',
            why: 'Unlocked, the password unchanged, and the cause found on RECEPTION-PC. Until the old password is taken off that PC, Jo will be locked out again tomorrow, so that’s the next ticket.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'it16', title: 'Support at a distance, and on the move',
    lessons: [
      {
        id: 'it16l1', title: 'Remote support', blurb: 'Remote Desktop, Quick Assist, and PowerShell sessions',
        steps: [
          { t: 'learn', h: 'Helping without walking over',
            md: 'Much support happens at a distance: the person is upstairs, at home, or in another office. Windows has two tools built in. Remote Desktop signs you in to another PC as if you were sitting at it. Quick Assist lets you see someone’s screen, and take control if they agree, while they watch.\n\nBoth are only for PCs you’re allowed to look after, and for people who asked for help.' },
          { t: 'learn', h: 'Remote Desktop',
            md: 'A PC can be reached by Remote Desktop only if it runs a business edition, such as Windows 11 Pro, not Home, and Remote Desktop is switched on in Settings, System, Remote Desktop. Then the Remote Desktop Services service, TermService, runs, and the firewall’s Remote Desktop rules let connections in, on port 3389.',
            setup: '@ps\n@admin\n@rdp', code: 'Get-Service TermService\n' + IT4_RDT },
          { t: 'learn', h: 'Who may connect',
            md: 'Administrators may connect, and so may members of the Remote Desktop Users group. Put an everyday account in that group, rather than making it an administrator.\n\nNever open port 3389 to the internet, where attackers try passwords against it all day. From outside, people connect through a VPN first.',
            setup: '@ps\n@admin\n@rdp', code: 'net localgroup "Remote Desktop Users" Jo /add\nnet localgroup "Remote Desktop Users"' },
          { t: 'learn', h: 'Rules switched off', oops: true,
            md: 'Remote Desktop is on here, and its service is running, but nobody can connect: someone has switched off its firewall rules. `Enable-NetFirewallRule -DisplayGroup` switches the whole group back on, from an administrator’s PowerShell.',
            setup: IT4_RDP, code: IT4_RDT + '\nEnable-NetFirewallRule -DisplayGroup "Remote Desktop"\n' + IT4_RDT },
          { t: 'learn', h: 'Quick Assist',
            md: 'Quick Assist comes with Windows 11: Ctrl, the Windows key and Q opens it. The helper signs in with a Microsoft account, and gets a security code that soon runs out. The person types it in and chooses Allow, and can watch everything; taking control is a second request they can refuse. The helper gets the same rights on the PC as the person, and no more.',
            setup: '@ps', code: 'quickassist' },
          { t: 'choice', q: 'A caller says they’re from Microsoft, Sam’s PC is infected, and Sam should open Quick Assist and type in their code. What should Sam do?',
            opts: ['Hang up, and ring the office’s own IT support', 'Type the code in quickly, before it spreads', 'Open Quick Assist, but refuse when asked to Allow', 'Ask for the caller’s name, then type the code in'], a: 0,
            why: 'Microsoft doesn’t ring people about infections. Quick Assist is for help you asked for, from someone you contacted yourself.' },
          { t: 'learn', h: 'PowerShell at a distance',
            md: 'Unit 15 used `Enter-PSSession` to work on DC01. It talks to the Windows Remote Management service, WinRM, on port 5985, and works between PCs in a domain once remoting is switched on with `Enable-PSRemoting`. Windows Server has it on already. Windows 11 doesn’t, and its WinRM service is stopped.\n\n`Invoke-Command` runs a command on many PCs at once, which Level 5 puts to work.',
            setup: '@ps', code: 'Get-Service WinRM' },
          { t: 'blank', q: 'Let Jo connect by Remote Desktop, without making Jo an administrator', code: `net localgroup ___ Jo /add`, gaps: ['"Remote Desktop Users"'],
            opts: ['"Remote Desktop Users"', 'Administrators', 'Users', '"Remote Users"'],
            why: 'A name with spaces needs quotes. Administrators would work, and give Jo far more than the job needs.' },
          { t: 'code', q: 'Jo should be able to reach OFFICE-PC14 by Remote Desktop, and can’t. Remote Desktop is on. In this administrator’s PowerShell, show the Remote Desktop firewall rules as a table of DisplayName and Enabled, switch the group on, and put Jo in the Remote Desktop Users group.', starter: ``, setup: IT4_RDP,
            hint: '`' + IT4_RDT + '`, `Enable-NetFirewallRule -DisplayGroup "Remote Desktop"`, then `net localgroup "Remote Desktop Users" Jo /add`.',
            sol: IT4_RDT + '\nEnable-NetFirewallRule -DisplayGroup "Remote Desktop"\nnet localgroup "Remote Desktop Users" Jo /add' }
        ]
      },
      {
        id: 'it16l2', title: 'Wi-Fi, laptops and phones', blurb: 'Saved networks, and devices that leave the building',
        steps: [
          { t: 'learn', h: 'The networks a PC remembers',
            md: 'Every Wi-Fi network a PC has joined is saved as a profile, and Windows joins it again by itself when it’s in range. `netsh wlan show profiles` lists them.\n\nSam’s PC has a Wi-Fi card as well as its cable, and remembers two networks: the office’s staff network, and its guest network.',
            setup: '@wifi', code: 'netsh wlan show profiles' },
          { t: 'learn', h: 'What it’s joined: show interfaces',
            md: '`netsh wlan show interfaces` describes the Wi-Fi adapter and what it’s joined now: the network’s name (SSID), the band and channel, the security (Authentication), and Signal, its strength. A weak signal explains many “slow Wi-Fi” tickets.',
            setup: '@wifi', code: 'netsh wlan show interfaces' },
          { t: 'learn', h: 'Forgetting a network',
            md: 'An office PC has no business on the guest network, which is kept apart from the office’s own servers and PCs. `netsh wlan delete profile` makes the PC forget one, so that it won’t join it again by itself.',
            setup: '@admin\n@wifi', code: 'netsh wlan delete profile name="Office-Guest"\nnetsh wlan show profiles' },
          { t: 'choice', q: 'Why remove the guest network’s profile from an office PC?',
            opts: ['On it, the PC can’t reach the office’s servers, and sits beside visitors’ devices', 'The guest network is slower, so every download on it takes far longer', 'Saved profiles take up space on the drive that Windows needs for updates', 'Windows can only remember one Wi-Fi network for each adapter at a time'], a: 0,
            why: 'A guest network keeps visitors away from the office’s own machines, and that works both ways. Office PCs belong on the staff network.' },
          { t: 'learn', h: 'Laptops leave the building',
            md: 'A laptop needs everything a desktop does, and more, because it can be lost: BitLocker, so a stolen one gives nothing away; a screen that locks after a few minutes; Defender and updates that work wherever it is; and the firewall’s Public profile on any network that isn’t yours.\n\nWhen one goes missing, the questions are what was on it, whether it was encrypted, and how fast its access can be stopped.' },
          { t: 'learn', h: 'Phones and tablets: MDM',
            md: 'Phones and tablets that open work email are looked after with mobile device management, MDM, such as Microsoft Intune. Once a device is enrolled, the organisation can insist on a PIN, encryption and recent updates, send it the apps and Wi-Fi it needs, and wipe it if it’s lost.\n\nA phone the business owns can be fully managed and wiped. On someone’s own phone, bring your own device, the business usually manages only its own apps and data, and a selective wipe removes just those.' },
          { t: 'choice', q: 'Jo’s own phone, which has work email on it, is lost. What does IT do?',
            opts: ['A selective wipe: the work apps and data go, and Jo’s own stay', 'A full wipe, straight away, to be certain nothing leaks', 'Nothing: it’s Jo’s own phone, so it isn’t IT’s concern', 'Reset Jo’s password, and leave the phone as it is'], a: 0,
            why: 'Work data is the business’s to remove; Jo’s photos aren’t. Changing Jo’s password is wise as well.' },
          { t: 'blank', q: 'Make the PC forget the guest network', code: `netsh wlan ___ profile name="Office-Guest"`, gaps: ['delete'],
            opts: ['delete', 'remove', 'forget', 'disconnect'],
            why: '`delete profile` removes a saved network. `disconnect` only leaves the one it’s on, and keeps the profile.' },
          { t: 'code', q: 'Sam’s PC still keeps the guest network’s profile. In this administrator’s Command Prompt, list the Wi-Fi profiles, make the PC forget Office-Guest, and list them again.', starter: ``, setup: '@admin\n@wifi', show: true,
            hint: '`netsh wlan show profiles`, `netsh wlan delete profile name="Office-Guest"`, then `netsh wlan show profiles` again.',
            sol: 'netsh wlan show profiles\nnetsh wlan delete profile name="Office-Guest"\nnetsh wlan show profiles' }
        ]
      },
      {
        id: 'it16l3', title: 'Build: ready to be reached', blurb: 'Three stages: protected, reachable, on the right Wi-Fi', build: true,
        steps: [
          { t: 'learn', h: 'Jo, from upstairs',
            md: 'For the next month Jo will cover Sam’s work from a desk upstairs, using OFFICE-PC14 by Remote Desktop. Before that, check the PC is protected, let Jo in, and tidy its Wi-Fi. You have an administrator’s PowerShell open.\n\nThree stages, and your commands carry over.',
            setup: IT4_RDP + '\n@wifi', code: 'Get-Service TermService' },
          { t: 'code', setup: IT4_RDP + '\n@wifi', show: 'all', q: 'Stage 1. Protected? Show Defender’s AMServiceEnabled, RealTimeProtectionEnabled and AntivirusSignatureAge as a table, then the firewall’s profiles as a table of Name and Enabled.', starter: ``,
            nudge: '`Select-Object` picks three of Defender’s properties. `Format-Table` lays out two of the firewall’s.',
            hint: '`Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusSignatureAge`, then `' + IT4_FWT + '`.',
            sol: IT4_R1 },
          { t: 'code', setup: IT4_RDP + '\n@wifi', carry: true, q: 'Stage 2. Reachable: switch on the firewall’s Remote Desktop rules, and put Jo in the Remote Desktop Users group.',
            starter: IT4_R1 + '\n',
            nudge: 'The rules go on as a group. The group’s name has spaces, so it needs quotes.',
            hint: '`Enable-NetFirewallRule -DisplayGroup "Remote Desktop"`, then `net localgroup "Remote Desktop Users" Jo /add`.',
            sol: IT4_R2 },
          { t: 'code', setup: IT4_RDP + '\n@wifi', carry: true, show: true, q: 'Stage 3. The right Wi-Fi: make the PC forget Office-Guest, then list the profiles it keeps.',
            starter: IT4_R2 + '\n',
            nudge: '`netsh` runs in PowerShell as it does in Command Prompt.',
            hint: '`netsh wlan delete profile name="Office-Guest"`, then `netsh wlan show profiles`.',
            sol: IT4_R2 + '\nnetsh wlan delete profile name="Office-Guest"\nnetsh wlan show profiles',
            why: 'That completes Level 4. Defender, the firewall, BitLocker, the domain, and help from a distance: keeping PCs safe is much of the work of looking after them, and Level 5 does it for many PCs at once.' }
        ]
      }
    ]
  }
);
