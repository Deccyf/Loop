  /* ───────── editor ───────── */
  const KEYS = {
    py: ['⇥', '(', ')', '"', ':', '=', '#', '+', '-', '*', '/', '<', '>', '%', '[', ']', '{', '}', '_', "'", ',', '.', '!'],
    js: ['⇥', '(', ')', '{', '}', '"', ';', '=', '`', '$', '+', '-', '*', '/', '<', '>', '!', '%', '[', ']', "'", '.', ',', '&', '|', '_'],
    sql: ['SELECT ', 'FROM ', 'WHERE ', '*', ',', "'", '=', '(', ')', ';', '<', '>', 'ORDER BY ', 'AND ', 'OR ', 'LIMIT ', 'GROUP BY ', 'COUNT(*)', 'AS ', 'JOIN ', 'ON ', 'DESC', '.', '%', '||', '_'],
    html: ['⇥', '<', '>', '/', '"', '=', '{', '}', ':', ';', '.', '#', '-', '(', ')', '!', '%', ','],
    jsx: ['⇥', '<', '>', '/', '{', '}', '(', ')', '=', '"', ';', "'", '.', ',', '[', ']', '`', '$', '+', '-', '!', '?', ':', '&', '|', '*'],
    xl: ['=', '(', ')', ':', ',', '"', '$', '+', '-', '*', '/', '&', '<', '>', '%', '^', '.'],
    git: ['-', '"', '.', '>', '/', '_', ':', '~', '=', '@'],
    sh: ['-', '|', '>', '/', '.', '~', '"', '*', '_', '$', "'", '=', ':', '&', ';', '<', '+', '%', '(', ')'],
    pc: [':', '-', '?', '#'],
    rs: ['?', '.', '/', ':', '-', '|', '#', '!', '_'],
    cw: ['=', ':', '#', '_', '-', '(', ')', '+', '"', '@', '0', '1'],
    win: ['\\', '/', '.', ':', '"', '*', '-', '>', '|', '_', '%', '?', '$', '{', '}', '(', ')', "'", ',', '@', '=', '[', ']', ';'],
    ps: ['$', '-', '|', '"', '_', '.', '{', '}', '(', ')', '@', '=', '*', '\\', '[', ']', "'", ',', ';', '+', '/', ':', '#', '<', '>', '%'],
    tsql: ["'", ',', '(', ')', '@', '=', '*', ';', '.', '<', '>', '+', '-', '_', '#', '%', '[', ']'],
    cf: ['⇥', '(', ')', '{', '}', '"', ';', '=', '.', ',', ':', '/', '?', '!', '+', '-', '[', ']', '`', '$', "'", '<', '>', '&', '|', '*', '_'],
    next: ['⇥', '<', '>', '/', '{', '}', '(', ')', '=', '"', ';', "'", '.', ',', '[', ']', '`', '$', '+', '-', '!', '?', ':', '&', '|', '*', '@']
  };
  KEYS.net = KEYS.sec = KEYS.sh;
  KEYS.mpy = KEYS.py;
  KEYS.ts = ['⇥', '(', ')', '{', '}', ':', '"', ';', '=', '|', '<', '>', '[', ']', '`', '$', '?', '+', '-', '*', '/', '!', "'", '.', ',', '&', '_'];   // TypeScript: JavaScript's, with the colon and bar of types near the front
  KEYS.lua = ['⇥', '(', ')', '"', '=', '.', ',', '{', '}', '[', ']', '#', '~', '<', '>', '+', '-', '*', '/', '%', '^', ':', "'", '_'];   // Lua: no semicolons or arrows; # for length and ~ for not equal
  const VOID = ['br', 'img', 'hr', 'input', 'meta', 'link'];
  /* Words the key row can finish for you. `words` follow anything, `dot` follows a full stop, `tags` follow an angle bracket. */
  const WORDS = {
    py: { words: ['print(', 'input(', 'if ', 'else:', 'elif ', 'for ', 'while ', 'in ', 'range(', 'def ', 'return ', 'len(', 'int(', 'str(', 'float(', 'True', 'False', 'None', 'and ', 'or ', 'not ', 'import ', 'from ', 'class ', 'self', 'try:', 'except ', 'finally:', 'raise ', 'break', 'continue', 'pass', 'lambda ', 'yield ', 'sorted(', 'sum(', 'min(', 'max(', 'list(', 'dict(', 'set(', 'enumerate(', 'zip(', 'abs(', 'round(', 'assert ', 'as ', 'is ', 'ValueError', 'KeyError', 'ZeroDivisionError', 'TypeError', '__init__', '__str__', '__len__', 'super()', 'isinstance(', 'any(', 'all(', 'map(', 'filter(', 'next(', 'reverse=True', 'key='],
      dot: ['append(', 'pop(', 'upper()', 'lower()', 'strip()', 'split(', 'join(', 'replace(', 'count(', 'index(', 'items()', 'keys()', 'values()', 'get(', 'sort(', 'remove(', 'insert(', 'title()', 'startswith(', 'endswith(', 'add(', 'popleft()', 'extend(', 'reverse()', 'capitalize()', 'find('] },
    js: { words: ['console.log(', 'let ', 'const ', 'function ', 'return ', 'if (', 'else ', 'for (', 'while (', 'of ', 'true', 'false', 'null', 'undefined', 'new ', 'class ', 'constructor(', 'this', 'extends ', 'super(', 'try ', 'catch (', 'finally ', 'throw ', 'break', 'continue', 'typeof ', 'async ', 'await ', 'Math.', 'Number(', 'String(', 'Object.', 'JSON.', 'Error(', 'Promise', 'setTimeout(', 'static ', 'get ', 'in ', 'instanceof ', 'Array', 'Map(', 'Set(', 'prompt('],
      dot: ['log(', 'length', 'push(', 'pop(', 'shift(', 'map(', 'filter(', 'reduce(', 'forEach(', 'find(', 'includes(', 'indexOf(', 'join(', 'split(', 'slice(', 'sort(', 'toUpperCase()', 'toLowerCase()', 'trim()', 'toFixed(', 'keys(', 'values(', 'entries(', 'some(', 'every(', 'message', 'name', 'then(', 'catch(', 'toString()', 'floor(', 'round(', 'random()', 'max(', 'min(', 'parse(', 'stringify(', 'has(', 'get(', 'set(', 'add(', 'size', 'replace(', 'startsWith(', 'reverse()', 'padStart('] },
    sql: { words: ['SELECT ', 'FROM ', 'WHERE ', 'ORDER BY ', 'GROUP BY ', 'HAVING ', 'LIMIT ', 'JOIN ', 'LEFT JOIN ', 'ON ', 'AS ', 'AND ', 'OR ', 'NOT ', 'IN (', 'LIKE ', 'BETWEEN ', 'IS NULL', 'DISTINCT ', 'COUNT(', 'SUM(', 'AVG(', 'MIN(', 'MAX(', 'DESC', 'ASC', 'INSERT INTO ', 'VALUES (', 'UPDATE ', 'SET ', 'DELETE FROM ', 'CREATE TABLE ', 'NULL', 'CASE ', 'WHEN ', 'THEN ', 'ELSE ', 'END', 'WITH ', 'ROW_NUMBER() OVER (', 'RANK() OVER (', 'PARTITION BY ', 'OVER (', 'LAG(', 'UNION ', 'UNION ALL', 'EXISTS (', 'NOT EXISTS (', 'CREATE VIEW ', 'CREATE INDEX ', 'CREATE TRIGGER ', 'CREATE TEMP TABLE ', 'REFERENCES ', 'PRAGMA foreign_keys = ON;', 'ON CONFLICT (', 'DO UPDATE SET ', 'excluded.', 'DENSE_RANK() OVER (', 'NTILE(', 'ROWS BETWEEN ', 'PRECEDING', 'CURRENT ROW', 'EXPLAIN QUERY PLAN', 'AFTER ', 'OLD.', 'NEW.', 'ALTER TABLE ', 'ADD COLUMN ', 'DROP TABLE ', 'BEGIN;', 'COMMIT;', 'ROLLBACK;', 'COALESCE(', 'UPPER(', 'LOWER(', 'LENGTH(', 'SUBSTR(', 'INTEGER', 'TEXT', 'PRIMARY KEY', 'NOT NULL', 'DEFAULT ', 'UNIQUE', 'CHECK (', 'IS NOT NULL', 'games', 'studios', 'sales', 'title', 'genre', 'price', 'year', 'sold_on', 'copies', 'game_id', "strftime('%Y-%m', ", 'ROUND(', 'CAST(', 'WITH RECURSIVE ', 'studio_id', 'name', 'country'], dot: ['id', 'title', 'genre', 'year', 'price', 'studio_id', 'name', 'country'] },
    html: { words: ['color', 'background-color', 'font-size', 'font-weight', 'font-family', 'text-align', 'padding', 'margin', 'border', 'border-radius', 'display', 'flex', 'gap', 'width', 'height', 'center', 'bold', 'solid', 'href=""', 'src=""', 'alt=""', 'class=""', 'id=""', 'justify-content', 'align-items', 'line-height', 'max-width', 'text-decoration', 'none', 'block', 'white', 'black', 'tomato', 'purple'],
      tags: ['h1>', 'h2>', 'h3>', 'p>', 'ul>', 'ol>', 'li>', 'a ', 'img ', 'div', 'span', 'strong>', 'em>', 'button>', 'style>', 'br>', 'table>', 'tr>', 'td>', 'th>', 'section>', 'header>', 'footer>', 'nav>', 'main>'], dot: [] }
  };
  WORDS.tsql = { words: ['SELECT ', 'SELECT TOP ', 'FROM ', 'WHERE ', 'ORDER BY ', 'GROUP BY ', 'DECLARE @', 'SET @', 'PRINT ', 'IF ', 'ELSE', 'BEGIN', 'END', 'WHILE ', 'EXEC ', 'CREATE PROCEDURE ', 'AS', 'INT', 'NVARCHAR(50)', 'GETDATE()', 'LEN(', 'ISNULL(', 'CONCAT(', 'CAST(', 'DATEADD(', 'DATEDIFF(', 'DATENAME(', 'YEAR(', 'MONTH(', 'COUNT(*)', 'SUM(', 'INSERT INTO ', 'VALUES (', 'UPDATE ', 'DELETE FROM ', 'JOIN ', 'ON ', 'AND ', 'OR ', 'NOT EXISTS (', 'NULL', 'DESC', 'INTO #', 'OFFSET ', 'ROWS', 'FETCH NEXT ', 'ROWS ONLY', 'IDENTITY(1,1)', 'PRIMARY KEY', 'NOT NULL', 'BEGIN TRY', 'END TRY', 'BEGIN CATCH', 'END CATCH', 'RETURN;', 'GO', 'STRING_AGG(', 'IIF(',
      'games', 'studios', 'sales', 'title', 'genre', 'price', 'year', 'studio_id', 'game_id', 'sold_on', 'copies', 'name', 'country'], dot: ['title', 'price', 'genre', 'year', 'id', 'name', 'copies', 'sold_on', 'game_id', 'studio_id'], tags: [] };
  WORDS.cf = { words: ['export default {', 'async fetch(request, env) {', 'return new Response(', 'return Response.json(', 'const url = new URL(request.url);', 'const ', 'let ', 'if (', 'else ', 'return ', 'await ', 'async ', 'new URL(', 'new Response(', 'Response.json(', 'request', 'env', 'url', 'status: ', 'headers: ', 'await request.json()', 'JSON.parse(', 'JSON.stringify(', 'Number(', 'String(', 'true', 'false', 'null', '"Cache-Control"', '// try: GET /'],
    dot: ['pathname', 'searchParams.get(', 'method', 'url', 'json()', 'headers.get(', 'get(', 'put(', 'delete(', 'prepare(', 'bind(', 'all()', 'first()', 'run()', 'results', 'length', 'map(', 'filter(', 'push(', 'slice('], tags: [] };
  WORDS.next = { words: ['export default function ', 'export default async function ', 'export async function GET() {', 'export const metadata = {', 'function ', 'return ', 'import ', 'const ', "import Link from 'next/link';", "from 'next/navigation';", "from 'react';", '"use client";', 'await ', 'async ', 'await params;', 'await fetch(', 'Response.json(', 'notFound()', 'children', 'params', 'Link', 'href=', 'className=', 'onClick={', 'key={', 'useState(', 'title: ', '// app/', 'page.js', 'layout.js', 'route.js', 'true', 'false', 'null'],
    dot: ['map(', 'json()', 'filter(', 'find(', 'length', 'includes(', 'name', 'id', 'title', 'target.value', 'push('], tags: [] };
  WORDS.git = { words: ['git ', 'git status', 'git add ', 'git commit -m "', 'git log --oneline', 'git log', 'git diff', 'git branch ', 'git switch ', 'git switch -c ', 'git merge ', 'git restore ', 'git restore --staged ', 'git push', 'git push -u origin ', 'git pull', 'git clone ', 'git remote add origin ', 'git init', 'echo "', 'touch ', 'cat ', 'ls', 'cd ', 'rm ',
      'status', 'add ', 'commit -m "', 'log', 'branch ', 'switch ', 'merge ', 'restore ', 'push', 'pull', 'clone ', 'init', 'remote ', 'origin ', 'main', '--oneline', '--staged'], dot: [], tags: [] };
  WORDS.xl = { words: ['SUM(', 'AVERAGE(', 'MIN(', 'MAX(', 'COUNT(', 'COUNTA(', 'IF(', 'AND(', 'OR(', 'NOT(', 'COUNTIF(', 'SUMIF(', 'AVERAGEIF(', 'ROUND(', 'IFERROR(', 'XLOOKUP(', 'VLOOKUP(', 'INDEX(', 'MATCH(', 'LEFT(', 'RIGHT(', 'MID(', 'LEN(', 'UPPER(', 'LOWER(', 'PROPER(', 'TRIM(', 'CONCAT(', 'TEXTJOIN(', 'TRUE', 'FALSE', 'COUNTIFS(', 'SUMIFS(', 'IFS('], dot: [], tags: [] };
  WORDS.jsx = { words: ['export default function ', 'function ', 'return ', 'import ', 'const ', 'let ', 'useState(', 'useEffect(', "from 'react';", 'className=', 'onClick={', 'onChange={', 'value={', 'key={', 'props', 'children', 'true', 'false', 'null', 'if (', 'else ', 'new ', 'console.log('],
    dot: ['map(', 'filter(', 'length', 'target.value', 'name', 'id', 'push(', 'includes(', 'join(', 'toUpperCase()', 'trim()', 'preventDefault()', 'slice(', 'find(', 'reduce('], tags: [] };
  WORDS.sh = { words: ['ls', 'ls -l', 'ls -a', 'cd ', 'cd ..', 'pwd', 'cat ', 'echo ', 'mkdir ', 'touch ', 'cp ', 'cp -r ', 'mv ', 'rm ', 'rm -r ', 'head -n ', 'tail -n ', 'wc -l', 'grep ', 'grep -c ', 'grep -i ', 'sort', 'sort -n', 'sort -rn', 'uniq -c', 'cut -d', 'find . -name ', 'chmod ', 'chmod +x ', 'sudo ', 'man ', 'history', 'whoami', 'ps aux', 'kill ', 'apt install ', 'apt update', 'systemctl status ', 'systemctl stop ', 'ping -c 2 ', 'ip addr', 'ip route', 'nslookup ', 'dig +short ', 'traceroute ', 'curl -I ', 'curl ', 'ss -tln', 'ufw status', 'ufw allow ', 'ufw enable', 'sha256sum ', 'base64 -d', 'tee ', 'tr ', 'awk ', 'notes.txt', 'todo.txt', 'documents', 'pictures', 'projects', 'report.txt', 'budget.csv', '/var/log/app.log', '/var/log/auth.log', '/etc/', '/etc/resolv.conf', 'loop.example', 'shop.example', '192.168.1.1', '1.1.1.1', 'nameserver '], dot: [], tags: [] };
  WORDS.net = { words: WORDS.sh.words, dot: [], tags: [] }; WORDS.sec = { words: WORDS.sh.words.concat(['lab', 'flag', 'find . -perm ', 'grep "Failed password" ']), dot: [], tags: [] };
  WORDS.pc = { words: K.pc.words(), dot: [], tags: [] };
  WORDS.mpy = { words: ['from machine import Pin', 'from machine import ', 'import time', 'Pin(', 'ADC(', 'PWM(', 'I2C(', 'Timer(', 'UART(', 'NeoPixel(', 'while True:', 'time.sleep(', 'time.sleep_ms(', 'time.ticks_ms()',
    'with open(', 'import os', 'import network', 'import requests', 'from secrets import SSID, PASSWORD', 'time.localtime()', 'lightsleep(', 'deepsleep(', 'import asyncio', 'async def ', 'await asyncio.sleep(', 'asyncio.create_task(', 'asyncio.run(main())', 'from machine import WDT', 'import gc'].concat(WORDS.py.words),
    dot: ['value(', 'on()', 'off()', 'toggle()', 'OUT', 'IN', 'PULL_UP', 'PULL_DOWN', 'sleep(', 'sleep_ms(', 'ticks_ms()', 'ticks_diff(', 'read_u16()', 'duty_u16(', 'freq(', 'duty_ns(', 'scan()', 'readfrom_mem(', 'text(', 'fill(', 'show()', 'irq(', 'readline()', 'write(', 'any()', 'decode()', 'read()', 'close()', 'active(True)', 'connect(', 'isconnected()', 'json()', 'accept()', 'publish(', 'feed()', 'create_task(', 'sleep_ms(', 'wait()', 'set()', 'mem_free()', 'collect()'].concat(WORDS.py.dot), tags: [] };
  WORDS.rs = { words: ['enable', 'configure terminal', 'conf t', 'end', 'exit', 'show running-config', 'show ip interface brief', 'show vlan brief', 'interface ', 'interface range ', 'ip address ', '255.255.255.0', 'no shutdown', 'description ', 'hostname ', 'ping ', 'copy running-config startup-config', 'vlan ', 'name ', 'switchport mode access', 'switchport access vlan ', 'line console 0', 'line vty 0 4', 'password ', 'login', 'enable secret ', 'banner motd #', 'ip default-gateway ', 'do ',
    'switchport mode trunk', 'show interfaces trunk', 'switchport trunk native vlan ', 'switchport trunk allowed vlan ', 'encapsulation dot1Q ', 'ip route ', 'ip dhcp excluded-address ', 'ip dhcp pool ', 'network ', 'default-router ', 'dns-server ', 'show ip dhcp binding', 'ip helper-address ', 'ssh -l ', 'lldp run', 'ipconfig /renew',
    // Level 3: access lists, NAT, port security, DHCP snooping, spanning tree and EtherChannel
    'access-list ', 'ip access-list extended ', 'ip access-list standard ', 'permit ', 'deny ', 'any', 'host ', '0.0.0.255', 'ip access-group ', 'access-class ', 'show access-lists',
    'ip nat inside', 'ip nat outside', 'ip nat inside source ', 'overload', 'show ip nat translations', 'switchport port-security', 'switchport port-security mac-address sticky', 'show port-security interface ',
    'ip dhcp snooping', 'ip dhcp snooping vlan ', 'ip dhcp snooping trust', 'show spanning-tree', 'spanning-tree vlan ', 'spanning-tree mode rapid-pvst', 'spanning-tree portfast', 'spanning-tree bpduguard enable',
    'channel-group ', 'show etherchannel summary',
    // Level 4: OSPF, IPv6, HSRP, NTP, logging and traceroute
    'router ospf 1', 'router-id ', 'network ', ' area 0', 'passive-interface ', 'default-information originate', 'show ip ospf interface brief', 'ip ospf cost ', 'ip ospf 1 area 0',
    'ipv6 unicast-routing', 'ipv6 address ', 'ipv6 route ', 'show ipv6 interface brief', 'show ipv6 route', 'standby 1 ip ', 'standby 1 priority ', 'standby 1 preempt', 'show standby brief',
    'ntp server ', 'show ntp associations', 'show clock', 'service timestamps log datetime msec', 'logging buffered', 'logging host ', 'logging trap ', 'show logging', 'traceroute '], dot: [], tags: [] };
  WORDS.cw = { words: K.cw.words(), dot: [], tags: [] };
  WORDS.ps = { words: ['Get-ChildItem', 'Get-Content ', 'Get-Command ', 'Get-Date', 'Get-Help ', 'Get-Item ', 'Get-Location', 'Get-Member', 'Get-Alias ', 'Get-Process', 'Get-Random ', 'Get-Service', 'Set-Location ', 'Set-Content ', 'Add-Content ',
    'New-Item ', 'Copy-Item ', 'Move-Item ', 'Remove-Item ', 'Rename-Item ', 'Test-Path ', 'Select-Object ', 'Where-Object { $_.', 'Sort-Object ', 'Measure-Object ', 'Group-Object ', 'ForEach-Object { ', 'Write-Host ', 'Write-Output ', 'Out-File ',
    'foreach (', 'if (', 'else {', 'elseif (', '-ItemType Directory', '-Destination ', '-WhatIf', '-Descending', '-First ', '-Property ', '-Filter ', '-Recurse', '-Directory', '-File', '-Examples', '-Format ', '-MemberType ', '-NewName ', '-Name ', '-Sum', '-Average',
    '-eq ', '-ne ', '-gt ', '-lt ', '-ge ', '-le ', '-like ', '-match ', '-and ', '-or ', '-not ', '-contains ', '-join ', '-split ', '-replace ', '$true', '$false', '$null', '$_', '[math]::Round(', '[int]', '[string]', '[ordered]@{', 'LastWriteTime', 'Extension', 'FullName', 'BaseName', 'Downloads', 'Documents', 'Pictures'],
    dot: ['Name', 'Length', 'Extension', 'LastWriteTime', 'FullName', 'BaseName', 'Count', 'Sum', 'Average', 'ToUpper()', 'ToLower()', 'Trim()', 'Replace(', 'Split(', 'Contains(', 'StartsWith(', 'EndsWith(', 'Substring(', 'AddDays(', 'ToString(', 'DayOfWeek', 'Year', 'Month', 'Day', 'GetType()', 'Keys', 'Values'], tags: [] };
  WORDS.win = { words: ['dir', 'dir /b', 'dir /o-s', 'cd ', 'cd ..', 'cd \\', 'type ', 'copy ', 'move ', 'del ', 'mkdir ', 'echo ', 'help', 'hostname', 'whoami', 'ipconfig', 'ipconfig /all', 'ipconfig /renew', 'ipconfig /release', 'ipconfig /flushdns', 'ipconfig /displaydns', 'ping ', 'ping -n 2 ', 'tracert ', 'nslookup ', 'systeminfo', 'tasklist', 'tasklist /fi "status eq not responding"', 'taskkill /im ', 'taskkill /pid ', ' /f', 'sc query spooler', 'net stop spooler', 'net start spooler', 'sfc /scannow', 'chkdsk', 'chkdsk C: /f', 'shutdown /r /t 0', 'net user', 'net user ', ' /active:yes', ' /add', ' /logonpasswordchg:yes', 'net localgroup Administrators', 'net accounts', '| find ', '192.168.1.1', '1.1.1.1', 'www.loop.example', 'files.office.example', 'Documents', 'Desktop', 'Downloads', 'notes.txt',
    // PowerShell (Level 2): its cmdlets and their parameters
    'powershell', 'Get-Command', 'Get-Help', 'Get-Service', 'Start-Service', 'Stop-Service', 'Restart-Service', 'Get-Process', 'Stop-Process', 'Select-Object', 'Where-Object', 'Sort-Object', 'Format-Table', 'Format-List',
    'Get-ComputerInfo', 'Get-CimInstance', 'Win32_OperatingSystem', 'Get-Volume', 'Get-NetIPConfiguration', 'Get-NetAdapter', 'Enable-NetAdapter', 'Test-Connection', 'Test-NetConnection', 'Resolve-DnsName',
    'Clear-DnsClientCache', 'New-PSDrive', 'Get-PSDrive', 'Get-SmbMapping', 'Get-Printer', 'Get-PrintJob', 'Remove-PrintJob', 'Get-ExecutionPolicy', 'Set-ExecutionPolicy', 'Set-Content', 'Get-Content', 'Write-Host', 'Out-File',
    'Restart-Computer', 'foreach', ' -Name ', ' -Noun ', ' -Property ', ' -First ', ' -Descending', ' -AutoSize', ' -Count ', ' -Quiet', ' -Port ', ' -Server ', ' -PrinterName ', ' -Scope CurrentUser', ' -Persist',
    ' -DriveLetter ', 'Status', 'Responding', 'LastBootUpTime', 'SizeRemaining', 'RemoteSigned', 'Ethernet', '$false', '$true', '$hosts', '-eq ',
    // Level 3: permissions, shares, the registry, Group Policy, tasks, event logs, restore points and backups
    'icacls ', ' /grant ', ' /remove ', ' /inheritance:d', ':(OI)(CI)M', 'Accounts', 'net share', ' /grant:', 'reg query ', 'reg export ', 'reg delete ', 'reg import ', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', ' /v ',
    'gpresult /r', 'gpupdate /force', 'schtasks', 'schtasks /query /tn ', 'schtasks /change /tn ', ' /disable', '"PhotoSync Updater"', 'robocopy ', ' /e', 'Get-ScheduledTask', 'Get-ScheduledTaskInfo', 'Disable-ScheduledTask', ' -TaskName ', ' -TaskPath ',
    'Get-WinEvent', ' -LogName ', ' -MaxEvents ', ' -FilterHashtable ', 'Get-HotFix', 'InstalledOn', 'Get-ComputerRestorePoint', 'Checkpoint-Computer', ' -Description ', 'Get-FileHash', 'Get-ItemProperty', 'Copy-Item',
    // Level 4: Defender, the firewall, BitLocker, the domain, remote support and Wi-Fi
    'Get-MpComputerStatus', 'Update-MpSignature', 'Start-MpScan', ' -ScanType FullScan', ' -ScanType QuickScan', 'Get-MpThreat', 'Get-MpThreatDetection', 'Remove-MpThreat', 'Disable-ComputerRestore', 'Enable-ComputerRestore', ' -Drive "C:\\"', 'Disable-NetAdapter',
    'Get-NetFirewallProfile', 'Set-NetFirewallProfile', ' -Enabled True', 'Get-NetConnectionProfile', 'Set-NetConnectionProfile', ' -NetworkCategory Private', 'Get-NetFirewallRule', 'Enable-NetFirewallRule', ' -DisplayGroup "Remote Desktop"',
    'manage-bde -status', 'manage-bde -protectors -get C:', 'Get-BitLockerVolume', 'Suspend-BitLocker', ' -MountPoint "C:"', ' -RebootCount 1', 'dsregcmd /status', ' /domain', 'Enter-PSSession DC01', 'Get-ADUser', ' -Properties LockedOut', 'Search-ADAccount -LockedOut', 'Unlock-ADAccount', 'Set-ADAccountPassword', ' -Identity ', ' -Reset',
    'Set-ADUser', ' -ChangePasswordAtLogon $true', 'net localgroup "Remote Desktop Users" ', 'netsh wlan show profiles', 'netsh wlan show interfaces', 'netsh wlan delete profile name=',
    // Level 5: winget, CSV files and functions, other PCs, hard faults, and new accounts
    'winget search ', 'winget install --id ', 'winget list', 'winget upgrade', ' --id ', ' --all', 'winget uninstall --id ', 'winget export -o ', 'winget import -i ', 'office-apps.json', ' --accept-package-agreements', ' --accept-source-agreements',
    'Import-Csv ', 'Export-Csv ', ' -NoTypeInformation', 'starters.csv', 'tickets.csv', 'function ', 'param(', '[PSCustomObject]@{', '$env:COMPUTERNAME', '.ToLower()', 'try {', 'catch {', ' -ErrorAction Stop', 'Invoke-Command', ' -ComputerName ', ' -ScriptBlock ', '$using:',
    'Group-Object ', ' -NoElement', 'Get-Date', '.AddDays(', 'Win32_ReliabilityRecords', 'Get-PhysicalDisk', 'Get-StorageReliabilityCounter', 'HealthStatus', 'TimeCreated', 'Message', "bcdedit /bootsequence '{memdiag}'",
    'Add-Computer -DomainName ', ' -NewName ', 'Rename-Computer', 'New-ADUser ', 'SamAccountName', 'UserPrincipalName', 'Add-ADGroupMember', ' -Members ', '"Accounts Team"', 'Enable-ADAccount', 'Disable-ADAccount', 'Get-ADPrincipalGroupMembership '], dot: [], tags: [] };
  WORDS.ts = { words: ['console.log(', 'let ', 'const ', 'function ', 'return ', 'type ', 'interface ', ': string', ': number', ': boolean', 'string[]', 'number[]', 'readonly ', 'if (', 'else ', 'for (', 'of ', 'typeof ', 'undefined', 'null', 'true', 'false', 'as const', 'Record<', 'Partial<', 'Promise<', 'async ', 'await ', 'class ', 'new ', 'unknown', 'never', 'void'], dot: WORDS.js.dot, tags: [] };
  WORDS.lua = { words: ['print(', 'local ', 'function ', 'return ', 'end', 'if ', 'then', 'elseif ', 'else', 'for ', 'do', 'while ', 'repeat', 'until ', 'in ', 'pairs(', 'ipairs(', 'break', 'nil', 'true', 'false', 'and ', 'or ', 'not ', 'tostring(', 'tonumber(', 'type(', 'table.', 'string.', 'math.', 'io.write(', 'io.read()', 'error(', 'pcall('],
    dot: ['insert(', 'remove(', 'concat(', 'sort(', 'format(', 'rep(', 'sub(', 'upper(', 'lower(', 'len(', 'find(', 'gsub(', 'floor(', 'ceil(', 'max(', 'min(', 'random(', 'abs(', 'sqrt(', 'huge', 'pi', 'write(', 'read()'], tags: [] };
  Object.keys(WORDS).forEach(k => { const w = WORDS[k]; w.stems = {}; w.words.forEach(x => { w.stems[x.replace(/[^A-Za-z0-9_]+$/, '').toLowerCase()] = 1; }); });
  const LH = 24, PADV = 20;
  /* On a touch screen the symbol keys are one row that scrolls sideways. A fade at the edge says that there are more, and it goes at the end of the row.
     (With a mouse the keys wrap instead: see the stylesheet.) */
  function keysEdge(kb) { const more = kb.scrollWidth > kb.clientWidth + 2, end = kb.scrollLeft + kb.clientWidth >= kb.scrollWidth - 4; kb.classList.toggle('more', more && !end); kb.classList.toggle('end', more && end); }
  function Editor(host, o) {
    o = Object.assign({ value: '', min: 4, max: 12, file: 'main.py', lang: 'py' }, o);
    // A tall screen has room for more rows than the limit asked for. (The formula bar and other small editors keep their size.)
    const MAXR = o.max > 9 ? Math.max(o.max, Math.min(28, Math.floor(((window.innerHeight || 0) - 430) / 24))) : o.max;
    const IND = K.LANG[o.lang].indent, opener = o.lang === 'py' || o.lang === 'mpy' ? /:\s*(#.*)?$/ : o.lang === 'lua' ? /(\b(then|do|else|repeat)|^(?!.*\bend\b).*\bfunction\b[^\n]*\)|[{(\[])\s*(--.*)?$/ : /[{(\[]\s*(\/\/.*)?$/;
    let WRAP = S.wrap !== false;                            // long lines fold on to the next row, unless that was switched off in the settings
    // in a terminal course, a task that could be a terminal session has the switch to it where the file's name would be (o.swap)
    host.innerHTML = '<div class="ed' + (WRAP ? ' wrap' : '') + '"><div class="ed-head' + (o.swap ? ' tv' : '') + '">' + (o.swap ? viewSwitch('script', o.lang) : '<span class="ed-file"><span>' + esc(o.file) + '</span></span>') + '<span class="ed-btns">' +
      (o.onStep ? '<button type="button" class="key sm k2" data-step>' + ICON.steps + 'Step</button>' : '') +
      '<button type="button" class="key sm" data-run>' + ICON.play + 'Run</button></span></div>' +
      '<div class="ed-body"><div class="ed-mark" hidden></div><div class="ed-gut" aria-hidden="true"><div></div></div><div class="ed-code"><pre class="ed-hl" aria-hidden="true"></pre>' +
      '<textarea class="ed-ta" wrap="' + (WRAP ? 'soft' : 'off') + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Code editor"></textarea>' +
      (WRAP ? '<textarea class="ed-probe" wrap="soft" aria-hidden="true" tabindex="-1" readonly></textarea>' : '') + '</div></div>' +
      '<div class="keys" role="toolbar" aria-label="Code symbols">' + KEYS[o.lang].map(k =>
        '<button type="button" tabindex="-1" data-k="' + esc(k) + '"' + (k === '⇥' ? ' class="tabk" aria-label="Indent"' : '') + '>' + (k === '⇥' ? ICON.tab : esc(k)) + '</button>').join('') + '</div></div>';
    const ta = $('.ed-ta', host), probe = $('.ed-probe', host), pre = $('.ed-hl', host), gut = $('.ed-gut div', host), runBtn = $('[data-run]', host), stepBtn = $('[data-step]', host), mark = $('.ed-mark', host);
    const kb = $('.keys', host); kb.addEventListener('scroll', () => keysEdge(kb), { passive: true }); requestAnimationFrame(() => keysEdge(kb));
    let prevLen = 0, markLine = 0, tops = [0], hts = [LH], lastW = 0;
    const scroll = () => {
      pre.style.transform = 'translate(' + (-ta.scrollLeft) + 'px,' + (-ta.scrollTop) + 'px)'; gut.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)';
      mark.hidden = !markLine;
      const bd = mark.parentNode; bd.classList.toggle('above', ta.scrollTop > 4); bd.classList.toggle('below', ta.scrollHeight - ta.scrollTop - ta.clientHeight > 4);   // a fade shows where there is more code
      if (markLine) { const k = Math.min(markLine, tops.length) - 1; mark.style.height = hts[k] + 'px'; mark.style.transform = 'translateY(' + (PADV / 2 + tops[k] - ta.scrollTop) + 'px)'; }
    };
    /* The coloured copy is one block per line of code. When lines fold, a line can be several rows tall, so each block is measured:
       its number in the gutter gets the same height, and the highlight band and the editor's own height follow the rows, not the lines. */
    const paint = () => {
      const rows = hl(ta.value, o.lang).split('\n'), n = rows.length;
      pre.innerHTML = rows.map(l => '<div class="el">' + (l || ' ') + '</div>').join('');
      const kids = pre.children, laid = WRAP && pre.offsetWidth > 0;
      let g = '', y = 0;
      tops = []; hts = [];
      for (let i = 0; i < n; i++) {
        const h = laid ? Math.max(LH, Math.round(kids[i].offsetHeight / LH) * LH) : LH;
        tops.push(y); hts.push(h); y += h;
        g += h === LH ? '<i>' + (i + 1) + '</i>' : '<i class="f" style="height:' + h + 'px">' + (i + 1) + '</i>';
      }
      gut.innerHTML = g;
      ta.style.height = (Math.min(Math.max(y / LH, o.min), MAXR) * LH + PADV) + 'px';
      lastW = pre.offsetWidth;
      // A browser that folds the typing layer differently from the coloured one would put the cursor in the wrong place.
      // A hidden twin of the typing layer, of no height, shows how tall the same text is when a textarea folds it. If that differs from
      // the coloured layer, this editor goes back to scrolling sideways, where the two can't disagree.
      if (laid && probe) {
        probe.value = ta.value;
        if (Math.abs(probe.scrollHeight - (y + PADV)) > 3 || Math.abs(ta.clientWidth - pre.clientWidth) > 1) {
          WRAP = false; pre.parentNode.parentNode.parentNode.classList.remove('wrap'); ta.setAttribute('wrap', 'off'); paint(); return;
        }
      }
      scroll();
    };
    let suggest = () => { };
    const changed = () => { prevLen = ta.value.length; paint(); suggest(); if (o.onChange) o.onChange(ta.value); };
    const insert = t => { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); changed(); };
    ta.value = o.value; prevLen = ta.value.length; paint();
    if (WRAP && typeof ResizeObserver === 'function') new ResizeObserver(() => { if (pre.offsetWidth !== lastW) paint(); }).observe(pre.parentNode);
    ta.addEventListener('scroll', scroll);
    // terminal tasks are typed, not pasted: typing a command out is how it's learned (their help shows commands to read, not to copy)
    if (o.typeOnly) ['paste', 'drop'].forEach(ev => ta.addEventListener(ev, e => { e.preventDefault(); toast('Type it in yourself. Typing a command out is how it sticks.'); }));
    ta.addEventListener('input', e => {
      let v = ta.value;
      if (!e.isComposing) {
        const c = K.cleanTyped(v);
        if (c !== v) { const p = ta.selectionStart + (c.length - v.length); ta.value = c; ta.setSelectionRange(p, p); v = c; }
      }
      const pos = ta.selectionStart;
      if (pos === ta.selectionEnd && v.length === prevLen + 1) {
        const before = v.slice(0, pos - 1), line = before.slice(before.lastIndexOf('\n') + 1);
        if (v[pos - 1] === '\n') {
          let ind = (line.match(/^[ \t]*/) || [''])[0];
          if (opener.test(line)) ind += IND;
          if (ind) ta.setRangeText(ind, pos, pos, 'end');
        } else if (o.lang === 'html' && v[pos - 1] === '>') {
          // finish the pair: typing <p> adds </p> after the cursor
          const mt = /<([a-zA-Z][a-zA-Z0-9]*)(?:\s[^<>]*)?>$/.exec(v.slice(0, pos));
          if (mt && !/\/>$/.test(mt[0]) && VOID.indexOf(mt[1].toLowerCase()) < 0 && v.slice(pos, pos + mt[1].length + 3).toLowerCase() !== '</' + mt[1].toLowerCase() + '>') ta.setRangeText('</' + mt[1] + '>', pos, pos, 'start');
        } else if (o.lang === 'lua' && /^ +(end|else|until)$/.test(line + v[pos - 1]) && (pos === v.length || v[pos] === '\n') && line.length >= IND.length) {
          // Lua: typing the end of a block steps it back out to the level of the line that opened it
          const prevs = before.slice(0, before.lastIndexOf('\n') + 1).replace(/\n$/, '').split('\n').filter(l => l.trim()), prev = prevs[prevs.length - 1] || '';
          const body = (prev.match(/^ */) || [''])[0].length + (opener.test(prev) && !/^\s*(end|until)\b/.test(prev) ? IND.length : 0), at = pos - line.length - 1;
          if ((line.match(/^ */) || [''])[0].length >= body && body >= IND.length) { ta.setRangeText('', at, at + IND.length, 'start'); ta.setSelectionRange(pos - IND.length, pos - IND.length); }
        } else if (o.lang !== 'py' && o.lang !== 'mpy' && v[pos - 1] === '}' && /^ +$/.test(line) && line.length >= IND.length) {
          ta.setRangeText('', pos - 1 - IND.length, pos - 1, 'start'); ta.setSelectionRange(pos - IND.length, pos - IND.length);
        }
      }
      changed();
    });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert(IND); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (o.onRun) o.onRun(); }
      else if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd) {
        const pos = ta.selectionStart, before = ta.value.slice(0, pos), line = before.slice(before.lastIndexOf('\n') + 1);
        if (line.length && /^ +$/.test(line) && line.length % IND.length === 0) { e.preventDefault(); ta.setRangeText('', pos - IND.length, pos, 'end'); changed(); }
      }
    });
    const keys = $('.keys', host), W = WORDS[o.lang];
    const sugBox = document.createElement('span'); sugBox.className = 'sugg'; keys.insertBefore(sugBox, keys.firstChild);
    let sugN = 0;
    /* Offer up to three ways to finish the word at the cursor: names already used in this code come first, then the language's own words. */
    suggest = () => {
      const pos = ta.selectionStart, v = ta.value, before = v.slice(0, pos), m = /[A-Za-z_][A-Za-z0-9_-]*$/.exec(before), list = [];
      if (m && document.activeElement === ta && pos === ta.selectionEnd && !/[A-Za-z0-9_]/.test(v.charAt(pos))) {
        const pre = m[0], low = pre.toLowerCase(), prev = before.charAt(before.length - pre.length - 1), names = [];
        (v.slice(0, pos - pre.length) + ' ' + v.slice(pos)).replace(/[A-Za-z_][A-Za-z0-9_]{2,}/g, w => { if (names.indexOf(w) < 0 && !W.stems[w.toLowerCase()]) names.push(w); return w; });
        const pool = o.lang === 'html' ? (prev === '<' || prev === '/' ? W.tags : W.words) : prev === '.' ? W.dot.concat(names) : names.concat(W.words), seen = {};
        for (let i = 0; i < pool.length && list.length < 3; i++) {
          const w = pool[i], k = w.toLowerCase();
          if (k.indexOf(low) === 0 && w.replace(/[^A-Za-z0-9_]+$/, '') !== pre && !seen[k]) { seen[k] = 1; list.push(w); }
        }
        sugN = pre.length;
      }
      const html = list.map(w => '<button type="button" tabindex="-1" class="sg" data-c="' + esc(w) + '" aria-label="Finish the word as ' + esc(w.trim()) + '">' + esc(w.trim()) + '</button>').join('');
      if (sugBox.innerHTML !== html) { sugBox.innerHTML = html; if (html) keys.scrollLeft = 0; }
    };
    ['keyup', 'click', 'focus'].forEach(ev => ta.addEventListener(ev, () => suggest()));
    ta.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== ta) sugBox.innerHTML = ''; }, 120));
    keys.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    keys.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c !== undefined) {
        const pos = ta.selectionStart, c = b.dataset.c, tag = o.lang === 'html' && />$/.test(c) ? c.slice(0, -1) : '';
        ta.setRangeText(c, pos - sugN, pos, 'end');
        // a finished HTML tag gets its closing partner, the same as when it's typed by hand
        if (tag && VOID.indexOf(tag) < 0) { const at = ta.selectionStart; ta.setRangeText('</' + tag + '>', at, at, 'start'); }
        changed(); ta.focus(); return;
      }
      insert(b.dataset.k === '⇥' ? IND : b.dataset.k); ta.focus();
    });
    runBtn.onclick = () => { if (o.onRun) o.onRun(); };
    if (stepBtn) stepBtn.onclick = () => o.onStep();
    if (o.swap) $('.tsw', host).onclick = e => { const b = e.target.closest('[data-view]'); if (b && b.dataset.view === 'term') o.swap(); };
    return {
      get value() { return ta.value; },
      set: v => { ta.value = v; ta.scrollTop = 0; ta.scrollLeft = 0; changed(); },
      busy: b => { runBtn.disabled = b; if (stepBtn) stepBtn.disabled = b; },
      mark: n => {
        markLine = n || 0;
        if (markLine) {
          const k = Math.min(markLine, tops.length) - 1, y = tops[k], lh = hts[k], h = ta.clientHeight - PADV;
          if (y < ta.scrollTop) ta.scrollTop = y; else if (y + lh > ta.scrollTop + h) ta.scrollTop = y + lh - h;
        }
        scroll();
      }
    };
  }

