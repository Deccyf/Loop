/* Ethical hacking, Level 2: protecting yourself (units 5 to 8). The same practice machine as Level 1, pointed at the learner's own
   accounts, devices and home network, and at what to do when something goes wrong. Defensive throughout.
   UK reporting routes (7726, report@phishing.gov.uk, 159, Report Fraud) were checked against NCSC, gov.uk and Stop Scams UK on 6 December 2026. */
var S2_ACC = `printf 'email sunshine1\\nbank correct-walrus-teapot\\nshop sunshine1\\nforum sunshine1\\ngames purple-kettle-zebra\\nphotos Tr0ub4dor\\n' > lab/accounts.txt`;
var S2_UPD = `sim upgrades curl openssl\nsudo apt install cowsay`;
var S2_BACK = `cp -r documents backup\necho "!!! scrambled !!!" > documents/report.txt`;
var S2_BACK2 = `cp -r documents backup\necho "!!! scrambled !!!" > documents/budget.csv`;
var S2_HOME = `echo "Bank PIN reminder: the year we met" > documents/bank-notes.txt\nchmod 644 documents/bank-notes.txt\nsim upgrades curl openssl`;
var S2_KNOWN = `printf '192.168.1.1\\n192.168.1.20\\n192.168.1.30\\n192.168.1.51\\n' > lab/known.txt`;
var S2_SHARE = `printf 'Party is at 7 on Saturday\\nOur postcode is AB1 2CD\\nBring a dish to share\\nThe wifi password is hunter2\\nSee you there\\n' > lab/invite.txt`;
var S2_LOG = `printf 'Dec  6 02:10:41 sshd: Failed password for sam from 203.0.113.50\\nDec  6 02:10:43 sshd: Failed password for sam from 203.0.113.50\\nDec  6 02:10:44 sshd: Failed password for sam from 203.0.113.50\\nDec  6 02:10:46 sshd: Accepted password for sam from 203.0.113.50\\nDec  6 07:58:20 sshd: Accepted password for sam from 192.168.1.51\\nDec  6 18:02:11 sshd: Accepted password for sam from 192.168.1.51\\n' > lab/auth.log`;
var S2_ROGUE = `mkdir /tmp/.cache\necho "echo working" > /tmp/.cache/update.sh\nsim proc 4100 sam 96.0 /tmp/.cache/update.sh`;
var S2_INC = S2_LOG + '\n' + S2_ROGUE;
COURSE_SEC.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'sc5', title: 'Your accounts',
    lessons: [
      {
        id: 'sc5l1', title: 'A password for every account', blurb: 'Why reuse is the real risk',
        steps: [
          { t: 'learn', h: 'From attacking to defending',
            md: 'Level 1 showed how attacks work. This level turns that round: how to make yourself a hard target. Most of it costs nothing and takes an evening.\n\nStart with passwords, because the commonest way into an account is a password that leaked from somewhere else. When one site is breached, attackers try the same email and password on every other site. If you reuse passwords, one leak opens everything.' },
          { t: 'choice', q: 'A site you use is breached, and your password there is leaked. When does that put your other accounts at risk?',
            opts: ['When they use the same password', 'When they use the same email address', 'When they were made in the same year', 'Always, whatever their passwords'], a: 0,
            why: 'Attackers try leaked pairs of email and password everywhere. A different password on each account stops the leak spreading.' },
          { t: 'learn', h: 'A manager does the remembering',
            md: 'Nobody can remember a hundred different passwords, and nobody has to. A password manager creates a long random one for each account, stores them encrypted, and fills them in for you. You remember one strong passphrase, for the manager itself.\n\nThe ones built into phones and browsers are a good start. A manager also refuses to fill in a password on a fake site, because the address doesn’t match.' },
          { t: 'choice', q: 'Why does a password manager help against phishing, as well as against weak passwords?',
            opts: ['It only fills a password in on the real site’s address', 'It scans emails for scams', 'It changes your passwords every week', 'It hides your email address from senders'], a: 0,
            why: 'A look-alike address can fool a person. It can’t fool a program that compares the address letter by letter.' },
          { t: 'learn', h: 'Finding reuse',
            md: 'Managers also audit what they hold. Here’s that check done by hand, on a made-up list of accounts and passwords.\n\n`cut` pulls out the second word of each line. Sorting brings repeats together, and `uniq -d` shows only the lines that are repeated.',
            setup: S2_ACC, code: `cat lab/accounts.txt\ncut -d" " -f2 lab/accounts.txt | sort | uniq -d` },
          { t: 'choice', q: 'You find one password used on your email, a shop and a forum. Which do you change first?',
            opts: ['The email account', 'The forum', 'The shop', 'It makes no difference'], a: 0,
            why: 'Email is the key to everything else, because password reset links are sent there. Secure it first, then work down.' },
          { t: 'learn', h: 'Has it leaked already?',
            md: 'The site haveibeenpwned.com tells you which known breaches include your email address. The UK’s National Cyber Security Centre recommends it, and many password managers run the same check.\n\nAn address in a breach doesn’t mean you’ve been hacked. It means the password you used on that site should be treated as public.' },
          { t: 'code', q: 'Using lab/accounts.txt, show a count for each password, with the most used first.', starter: ``, setup: S2_ACC,
            alt: `printf 'bank2 correct-walrus-teapot\\nclub correct-walrus-teapot\\nwork correct-walrus-teapot\\nnews correct-walrus-teapot\\n' >> lab/accounts.txt`,
            must: [[/\buniq\b/, 'Use `uniq -c` to do the counting.']],
            hint: 'Pull out the passwords with `cut -d" " -f2 lab/accounts.txt`, then pipe through `sort`, `uniq -c` and `sort -rn`.',
            sol: `cut -d" " -f2 lab/accounts.txt | sort | uniq -c | sort -rn` }
        ]
      },
      {
        id: 'sc5l2', title: 'Second factors and passkeys', blurb: 'So that a stolen password isn’t enough',
        steps: [
          { t: 'learn', h: 'Something you have',
            md: 'A second factor means that signing in takes two things: the password, and proof that you’re holding your phone or a key. A thief with only the password is stuck.\n\nIt’s called two-step verification, 2SV or MFA, depending on who’s talking. Turn it on for your email first, then for banking and anything that holds payment details.' },
          { t: 'choice', q: 'An attacker has your email password, and your account has a second factor turned on. What happens?',
            opts: ['They’re asked for a code they can’t produce', 'They get in, but you’re told about it', 'The account is deleted', 'Nothing: the second factor only protects new accounts'], a: 0,
            why: 'The password alone no longer opens the door. You’ll usually get an alert too, which is your cue to change it.' },
          { t: 'learn', h: 'How the six digits work',
            md: 'An authenticator app and the website share a secret, set up once when you scan the QR code. Each side mixes that secret with the current time and hashes the result. Both arrive at the same six digits, with nothing sent between them.\n\nHere’s the idea with the tools you know. A minute later, the code is completely different. Real apps use a standard formula, and change every thirty seconds.',
            code: `echo "kettle-42 09:15" | sha256sum | cut -c1-6\necho "kettle-42 09:16" | sha256sum | cut -c1-6` },
          { t: 'choice', q: 'Why is a code from an authenticator app safer than one sent by text message?',
            opts: ['It’s worked out on your phone, so there’s no message to intercept', 'It has more digits, so it takes longer to guess', 'It works even when the password is wrong', 'It stays valid until the next time you sign in'], a: 0,
            why: 'A phone number can be moved to an attacker’s SIM card by tricking the phone company. A code made on the device never travels at all.' },
          { t: 'learn', h: 'Passkeys',
            md: 'A passkey replaces the password altogether. Your device holds a private key and proves it has it, unlocked by your fingerprint, face or PIN. The site only ever stores the matching public key, which is useless to a thief.\n\nA passkey is tied to the real site’s address, so a fake site can’t ask for it. That makes it the first widely used sign-in that phishing can’t steal.' },
          { t: 'choice', q: 'What does a website store when you sign in with a passkey?',
            opts: ['A public key, which can’t be used to sign in', 'Your fingerprint, as a scan', 'A copy of your private key', 'Your password, hashed and salted'], a: 0,
            why: 'Your fingerprint never leaves your device, and nor does the private key. A breach of the site leaks nothing an attacker can use.' },
          { t: 'learn', h: 'The back door',
            md: 'Attackers who can’t get past the front door try account recovery. Check what yours relies on: an old email address you no longer control, or a phone number you’ve since given up, lets someone else reset your password.\n\nSave the backup codes a service gives you when you turn on a second factor. Keep them somewhere offline. They’re the way back in if you lose your phone.' },
          { t: 'code', q: 'Work out the six-character code for the secret kettle-42 at 14:30, the way the example did.', starter: ``,
            must: [[/sha256sum/, 'Hash the text with `sha256sum`.'], [/cut/, 'Keep only the first six characters with `cut -c1-6`.']],
            hint: '`echo "kettle-42 14:30" | sha256sum | cut -c1-6`.',
            sol: `echo "kettle-42 14:30" | sha256sum | cut -c1-6` }
        ]
      },
      {
        id: 'sc5l3', title: 'Spotting the con', blurb: 'Calls, texts and the pattern behind them',
        steps: [
          { t: 'learn', h: 'Every scam has the same shape',
            md: 'The technology changes, and the script doesn’t. Someone you weren’t expecting gets in touch. They say they’re from somewhere official: your bank, a courier, the tax office, tech support. There’s a problem, it’s urgent, and they’ll help you fix it right now.\n\nThree signs give it away: hurry, secrecy, and an unusual way to pay or to prove who you are. A real organisation will always let you hang up and call back.' },
          { t: 'spot', q: 'Tap the line that makes this text message a scam.',
            code: `Parcelway: we tried to deliver today.\nA redelivery fee of £1.45 is due.\nPay at parcelway-redelivery.example\nYour parcel will be returned if unpaid.`, a: 3,
            why: 'The link is the trap: a look-alike address that asks for card details. Couriers don’t charge small fees by text. If you’re expecting a parcel, go to the courier’s own site yourself.' },
          { t: 'choice', q: 'Someone phones, says they’re from your bank’s fraud team, and asks you to move your money to a “safe account”. What’s true?',
            opts: ['It’s a scam: no bank ever asks for that', 'It’s genuine if they know your name and address', 'It’s genuine if the number on your screen is the bank’s', 'It’s genuine if they stay calm and polite'], a: 0,
            why: 'Names and addresses are in old breaches, and the number shown on your phone can be faked. Hang up. In the UK, dial 159 to be put through to your real bank.' },
          { t: 'learn', h: 'Check through a route you trust',
            md: 'The defence is always the same. Stop, and reach the organisation in a way the caller didn’t give you: the number on your card, the app you already have, the address you type yourself.\n\nThe same goes for messages from people you know. A text from “Mum” on a new number asking for money gets a phone call to her old one.' },
          { t: 'choice', q: 'A message from your manager’s name, on an unfamiliar number, asks you to buy gift cards for a client, quickly and quietly. What do you do?',
            opts: ['Speak to your manager in person, or on a number you have', 'Reply to ask whether it’s really them', 'Buy one card, to see what happens next', 'Ignore it, and tell nobody about it'], a: 0,
            why: 'Replying only reaches the sender. And telling your team matters, because the same message has probably gone to others.' },
          { t: 'learn', h: 'Report it',
            md: 'Reporting takes a few seconds, and gets scams taken down. In the UK, forward a scam text to 7726, which is free. Forward a scam email to report@phishing.gov.uk.\n\nIf you’ve lost money or handed over details, tell your bank straight away. Then report it to Report Fraud, at reportfraud.police.uk or on 0300 123 2040. In Scotland, call Police Scotland on 101.' },
          { t: 'type', q: 'In the UK, which number do you forward a scam text message to?', answers: ['7726'],
            why: '7726 spells SPAM on a phone keypad. Your provider uses the reports to block the sender.' },
          { t: 'choice', q: 'You’ve given your card details to a fake delivery site. What comes first?',
            opts: ['Ring your bank, using the number on your card', 'Wait to see whether money is taken', 'Change your email password', 'Delete the text message'], a: 0,
            why: 'Banks can stop a card in seconds, and speed decides how much is lost. Keep the message, because it’s evidence for the report.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'sc6', title: 'Your devices',
    lessons: [
      {
        id: 'sc6l1', title: 'Updates, and what’s installed', blurb: 'Close the holes that are already public',
        steps: [
          { t: 'learn', h: 'The dullest advice is the best',
            md: 'Many successful attacks on devices use flaws that already have a fix. The owner just hadn’t installed it. Turning on automatic updates, on your phone, your computer and your browser, defeats more attacks than anything you could buy.\n\nA device that no longer receives updates at all is a risk to everything it connects to. That goes for old phones, routers and smart-home gadgets too.',
            setup: S2_UPD, code: `apt list --upgradable\nsudo apt update\nsudo apt upgrade` },
          { t: 'choice', q: 'Your phone says an update is ready, and you’re busy. What’s the risk in leaving it for a month?',
            opts: ['The flaws it fixes are public, and can be used against you meanwhile', 'The update will expire', 'The phone will slow down until it’s installed', 'There’s none: updates only add features'], a: 0,
            why: 'Once a fix is out, attackers can study it to find the hole. Unpatched devices are what they go looking for.' },
          { t: 'learn', h: 'Less installed, less to attack',
            md: 'Every program on a device is more code that can have flaws. Remove what you don’t use. On a phone or computer, that also means apps you tried once, and browser extensions you’ve forgotten.\n\nOn this machine, `apt list --installed` shows what’s there, and `sudo apt remove` takes a program off.',
            setup: S2_UPD, code: `apt list --installed\nsudo apt remove cowsay` },
          { t: 'choice', q: 'Where is the safest place to get software from?',
            opts: ['The official app store, or the maker’s own site', 'The first result of a web search', 'A link in an email offering it free', 'A forum post with a download attached'], a: 0,
            why: 'Fake download pages are among the commonest ways malware arrives. Adverts above search results are a favourite spot for them.' },
          { t: 'learn', h: 'What apps are allowed to do',
            md: 'On a phone, every app asks for permissions: your location, contacts, camera, microphone. A torch app has no need for your contacts. Go through the permission settings once, and take away anything that makes no sense for what the app does.\n\nIt’s least privilege again, from Level 1, applied to your own pocket.' },
          { t: 'choice', q: 'A free game asks for access to your contacts and your microphone. What’s the sensible response?',
            opts: ['Refuse both, and see whether the game still works', 'Allow both, since it asked', 'Allow them once you’ve reached level 10', 'Turn off the phone’s updates instead'], a: 0,
            why: 'An app that works without a permission never needed it. One that refuses to run without your contacts is telling you what it’s really for.' },
          { t: 'code', q: 'Bring this machine up to date: refresh the list, and install the waiting updates. Then remove cowsay, a program nobody uses.', starter: ``, setup: S2_UPD,
            hint: '`sudo apt update`, `sudo apt upgrade`, then `sudo apt remove cowsay`.',
            sol: `sudo apt update\nsudo apt upgrade\nsudo apt remove cowsay` }
        ]
      },
      {
        id: 'sc6l2', title: 'Backups', blurb: 'The one defence that always works',
        steps: [
          { t: 'learn', h: 'When prevention fails',
            md: 'Ransomware scrambles your files and demands payment for the key. Phones get lost, drives fail, and people delete the wrong folder. A backup turns each of those from a disaster into an afternoon’s nuisance.\n\nThe rule of thumb is 3-2-1: three copies of anything that matters, on two different kinds of storage, with one of them somewhere else. Your laptop, an external drive and a cloud service make three, two and one.' },
          { t: 'choice', q: 'Your only backup is an external drive that’s always plugged into your laptop. What’s the weakness?',
            opts: ['Whatever hits the laptop, from ransomware to fire, hits the drive', 'External drives are too slow for backups', 'The laptop can’t start with it attached', 'The backup can’t be read by other computers'], a: 0,
            why: 'Ransomware scrambles every drive it can reach. A copy needs to be offline or off-site to survive what destroys the original.' },
          { t: 'learn', h: 'A backup you can prove',
            md: 'A fingerprint shows whether a copy is good. Here a file has been scrambled. Its fingerprint no longer matches the backup’s, so the backup is the one to trust.\n\nCopying it back puts things right, and the fingerprints match again.',
            setup: S2_BACK, code: `sha256sum documents/report.txt backup/report.txt\ncp backup/report.txt documents/report.txt\nsha256sum documents/report.txt backup/report.txt` },
          { t: 'choice', q: 'How do you know a backup will work when you need it?',
            opts: ['You’ve restored a file from it as a test', 'The backup program says it finished', 'The drive’s light is on', 'It was expensive'], a: 0,
            why: 'Plenty of people discover their backup was empty on the day they need it. Restore one file, once, to find out now.' },
          { t: 'learn', h: 'Old versions matter too',
            md: 'A backup that copies every change straight away will faithfully copy scrambled files over good ones. Good backup tools keep versions, so that you can go back to last Tuesday.\n\nPhotos, documents and anything you made yourself are what’s worth protecting. Programs can be installed again. Memories can’t.' },
          { t: 'choice', q: 'Ransomware scrambled your files on Monday, and your cloud service synced the scrambled copies. What saves you?',
            opts: ['Version history, to roll back to before Monday', 'Syncing again', 'Renaming the files', 'Paying quickly, before the price rises'], a: 0,
            why: 'Sync isn’t backup: it copies mistakes as faithfully as everything else. Version history, or a separate offline copy, is what lets you go back.' },
          { t: 'code', q: 'The file documents/budget.csv has been scrambled. Restore it from the backup folder. Then show the fingerprints of both copies, to prove they match.', starter: ``, setup: S2_BACK2, show: true,
            hint: '`cp backup/budget.csv documents/budget.csv`, then `sha256sum documents/budget.csv backup/budget.csv`.',
            sol: `cp backup/budget.csv documents/budget.csv\nsha256sum documents/budget.csv backup/budget.csv` }
        ]
      },
      {
        id: 'sc6l3', title: 'Build: look after your own machine', blurb: 'Three stages of everyday protection', build: true,
        steps: [
          { t: 'learn', h: 'An hour’s work, once',
            md: 'This build gives a personal machine the three protections that matter most: private files kept private, a backup, and the system’s own defences switched on.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: S2_HOME, code: `ls -l documents\napt list --upgradable\nsudo ufw status` },
          { t: 'code', q: 'Stage 1. The file documents/bank-notes.txt can be read by every user of this machine. Make it readable and writable by you alone.', starter: ``, setup: S2_HOME,
            hint: '`chmod 600 documents/bank-notes.txt`.',
            sol: `chmod 600 documents/bank-notes.txt` },
          { t: 'code', carry: true, q: 'Stage 2. Make a backup: copy the whole documents folder to a new folder called backup.', setup: S2_HOME,
            starter: `chmod 600 documents/bank-notes.txt\n`,
            hint: '`cp -r documents backup`. The `-r` copies a folder and everything in it.',
            sol: `chmod 600 documents/bank-notes.txt\ncp -r documents backup` },
          { t: 'code', carry: true, show: true, q: 'Stage 3. Install the waiting updates, switch the firewall on, and show its status.', setup: S2_HOME,
            starter: `chmod 600 documents/bank-notes.txt\ncp -r documents backup\n`,
            hint: '`sudo apt update`, `sudo apt upgrade`, `sudo ufw enable`, then `sudo ufw status`.',
            sol: `chmod 600 documents/bank-notes.txt\ncp -r documents backup\nsudo apt update\nsudo apt upgrade\nsudo ufw enable\nsudo ufw status`,
            why: 'Private files, a backup, updates and a firewall. On your own phone and computer the same four are a few switches in Settings, and they stop nearly everything aimed at ordinary people.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'sc7', title: 'Your network',
    lessons: [
      {
        id: 'sc7l1', title: 'Your router', blurb: 'The front door of your home network',
        steps: [
          { t: 'learn', h: 'The box everyone forgets',
            md: 'Everything in your home reaches the internet through the router, and it’s the least looked-after device most people own. Four settings matter.\n\nChange the password for its settings page, which is separate from the Wi-Fi password. Let it update itself. Use WPA3 or WPA2 for the Wi-Fi, with a long passphrase. And switch off WPS, the button that pairs devices by a short PIN, which can be guessed.' },
          { t: 'choice', q: 'Why change the password for the router’s settings page?',
            opts: ['The default is often the same on every unit, or printed on the box', 'It makes the Wi-Fi faster', 'Routers stop working with the default after a year', 'It hides the network’s name'], a: 0,
            why: 'Whoever opens that page controls where all your traffic goes. A default password is the first thing anyone tries.' },
          { t: 'learn', h: 'A network for guests and gadgets',
            md: 'Most routers can run a second network, usually called a guest network. Devices on it reach the internet and nothing else in your home.\n\nPut visitors on it. Put smart plugs, cameras and TVs on it too. They’re the devices least likely to get updates, and a weak one then can’t be used to reach your laptop.' },
          { t: 'choice', q: 'Why put smart-home gadgets on the guest network?',
            opts: ['A weak gadget then can’t reach your computers and phones', 'Gadgets only work on guest networks', 'It doubles their Wi-Fi range', 'It stops them using electricity'], a: 0,
            why: 'It’s the attack surface idea from Level 1. You can’t fix a cheap camera’s software, so you limit what it can touch.' },
          { t: 'learn', h: 'Who’s on your network?',
            md: 'Your router’s settings page lists every connected device, and it’s worth knowing what’s normal. From a computer, `ip neigh` shows the neighbours it has seen.\n\nHere the addresses that are in use are compared with a list of the ones you recognise. `uniq -u` shows a line that appears only once, which is the stranger.',
            setup: S2_KNOWN, code: `ip neigh | cut -d" " -f1 > seen.txt\ncat lab/known.txt\ncat seen.txt lab/known.txt | sort | uniq -u` },
          { t: 'choice', q: 'You find a device on your network that you don’t recognise. What’s the sensible first step?',
            opts: ['Work out what it is: it’s usually a gadget you’d forgotten', 'Reset the router to factory settings', 'Unplug everything in the house at once', 'Report it to the police straight away'], a: 0,
            why: 'Most strangers turn out to be a TV, a doorbell or a visitor’s phone. If it really isn’t yours, change the Wi-Fi passphrase, which removes everything until it’s typed in again.' },
          { t: 'code', q: 'Save the addresses this machine can see into a file called seen.txt, one on each line. Then show the address that isn’t in lab/known.txt.', starter: ``, setup: S2_KNOWN, show: true,
            hint: '`ip neigh | cut -d" " -f1 > seen.txt`, then `cat seen.txt lab/known.txt | sort | uniq -u`.',
            sol: `ip neigh | cut -d" " -f1 > seen.txt\ncat seen.txt lab/known.txt | sort | uniq -u` }
        ]
      },
      {
        id: 'sc7l2', title: 'Other people’s Wi-Fi', blurb: 'Cafés, hotels and trains',
        steps: [
          { t: 'learn', h: 'A network you don’t control',
            md: 'On public Wi-Fi you’re sharing a network with strangers, and whoever runs it sits between you and everything you visit. They can see which sites you connect to. Anything sent without encryption, they can read.\n\nAnyone can also set up a hotspot with a convincing name. “Station Free WiFi” might be the station’s, or a laptop in someone’s bag.' },
          { t: 'choice', q: 'On public Wi-Fi, what protects the contents of what you send to a website?',
            opts: ['The site using HTTPS', 'The Wi-Fi having a password', 'Your phone’s screen lock', 'Private browsing mode'], a: 0,
            why: 'HTTPS encrypts the conversation from your device all the way to the site. A shared Wi-Fi password is known to everyone in the café.' },
          { t: 'learn', h: 'Checking for HTTPS',
            md: 'A well-run site refuses plain HTTP and sends you to the secure version. You can see it happen. The first reply here is a redirect to https, and the second is the secure site answering.\n\nBrowsers now warn you when a page isn’t secure. Take the warning seriously on a network that isn’t yours.',
            code: `curl -I http://shop.example\ncurl -I https://shop.example` },
          { t: 'choice', q: 'What does a VPN change on public Wi-Fi?',
            opts: ['The network’s owner sees only encrypted traffic to the VPN company', 'It makes every website safe to trust', 'It stops phishing emails reaching your inbox', 'It removes the need for HTTPS on websites'], a: 0,
            why: 'A VPN moves your trust from the café to the VPN company, which now sees what the café would have. Choose one you have reason to trust, or use your phone’s own data.' },
          { t: 'learn', h: 'Simple habits',
            md: 'For anything that matters, such as banking, your phone’s mobile data is safer than any public Wi-Fi. A phone can also share its connection with a laptop as a hotspot.\n\nTell your devices to forget public networks once you’ve finished, or they’ll join anything with the same name later. And treat a pop-up that asks you to install something in order to get online as an attack.' },
          { t: 'choice', q: 'You need to check your bank balance in a café. Which is the safest way?',
            opts: ['The bank’s app, over mobile data', 'The café Wi-Fi, in a private browsing window', 'The café Wi-Fi, typing the address carefully', 'A link from the bank’s last email'], a: 0,
            why: 'Mobile data cuts the café out altogether, and the bank’s own app talks only to the bank.' },
          { t: 'code', q: 'Check that news.example answers securely: show only the first line of its response over https.', starter: ``,
            must: [[/https:\/\//, 'Ask for the secure address, which starts with https://.']],
            hint: '`curl -I https://news.example | head -n 1`. On a real machine, add `-s` as well, or `curl` draws a progress table when its output goes into a pipe.',
            sol: `curl -I https://news.example | head -n 1` }
        ]
      },
      {
        id: 'sc7l3', title: 'What you give away', blurb: 'Privacy as a defence',
        steps: [
          { t: 'learn', h: 'Attackers do their homework',
            md: 'A convincing scam starts with facts about you. Your employer, your birthday, your pet’s name, where you were last weekend: most of it comes from what people post themselves.\n\nThe same facts are the answers to “security questions”. Your first school and your mother’s maiden name aren’t secrets. Treat those questions as second passwords: give a made-up answer, and keep it in your password manager.' },
          { t: 'choice', q: 'A site insists on a security question: the name of your first pet. What’s the safest answer?',
            opts: ['A random phrase, saved in your password manager', 'The pet’s real name', 'The pet’s name spelt backwards', 'The same answer you use everywhere'], a: 0,
            why: 'The site only checks that the answer matches. It doesn’t have to be true, and the truth is often on your social media.' },
          { t: 'learn', h: 'Look before you share',
            md: 'Before a file leaves your hands, look for what’s in it that shouldn’t travel. Here `grep` checks an invitation for two things with one search. `-E` lets a bar mean “or”, and `-n` shows the line numbers.\n\nPhotos carry hidden details as well: often the exact place and time they were taken. Most phones can strip the location when you share.',
            setup: S2_SHARE, code: `cat lab/invite.txt\ngrep -n -i -E "password|postcode" lab/invite.txt` },
          { t: 'choice', q: 'What can a photo reveal, apart from what’s in the picture?',
            opts: ['Where and when it was taken, if the location was saved with it', 'Your phone’s passcode, hidden in the file', 'Your contact list, attached to the image', 'Nothing: a photo is only coloured pixels'], a: 0,
            why: 'Cameras save details alongside the image. A photo taken at home and posted publicly can give away your address.' },
          { t: 'learn', h: 'Smaller targets',
            md: 'Close accounts you no longer use: each is a copy of your details waiting to be breached. Give a service only what it needs. A shop doesn’t need your date of birth to sell you socks.\n\nOn social media, set your posts to friends only, and check what a stranger can see of your profile. It takes five minutes, and removes most of what a scammer would use.' },
          { t: 'choice', q: 'Why close an online account you haven’t used for years?',
            opts: ['Your details there can still leak in a breach', 'It’s slowing down your internet', 'Unused accounts cost money', 'It frees up your email address'], a: 0,
            why: 'Old accounts usually have old, reused passwords too. Closing them removes a risk you get nothing in return for.' },
          { t: 'code', q: 'Before lab/invite.txt is sent to a group chat, find every line that mentions a password or a postcode. Show them with their line numbers.', starter: ``, setup: S2_SHARE,
            alt: `echo "Password for the gate is 4411" >> lab/invite.txt`,
            hint: '`grep -n -i -E "password|postcode" lab/invite.txt`.',
            sol: `grep -n -i -E "password|postcode" lab/invite.txt` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'sc8', title: 'When things go wrong',
    lessons: [
      {
        id: 'sc8l1', title: 'Signs of a break-in', blurb: 'What to look for, and where',
        steps: [
          { t: 'learn', h: 'What it looks like',
            md: 'A break-in rarely announces itself. The signs are small: a password that’s stopped working, a reset email you didn’t ask for, messages in your sent folder that you didn’t write, a sign-in alert from a place you’ve never been.\n\nMost services keep a list of recent sign-ins and of the devices that are signed in. It’s under security in the account’s settings. Learn where yours are before you need them.' },
          { t: 'choice', q: 'Which of these is the strongest sign that someone else is in your email account?',
            opts: ['A rule you didn’t make, sending your mail elsewhere', 'More spam than usual in your inbox', 'A slow connection when you sign in', 'An update notice from the provider'], a: 0,
            why: 'Forwarding rules are a favourite trick. They keep sending the attacker your mail even after you’ve changed the password, so always check for them.' },
          { t: 'learn', h: 'Reading the record',
            md: 'On a server, the log-in log tells the story. Failures on their own mean someone tried. The line that matters is a success from an address you don’t know, and here it comes straight after three failures.',
            setup: S2_LOG, code: `cat lab/auth.log\ngrep Accepted lab/auth.log` },
          { t: 'choice', q: 'The log shows three failed log-ins from 203.0.113.50, and then a success from the same address. What happened?',
            opts: ['Someone guessed the password', 'The owner mistyped their password', 'The log is faulty', 'The firewall blocked the attempts'], a: 0,
            why: 'It’s the pattern from Level 1, with the ending you hoped not to see. That password is now known to someone else.' },
          { t: 'learn', h: 'Normal, and not',
            md: 'Spotting the odd one out means knowing what’s normal. Tallying the successful log-ins by address shows two from the home network, and one from somewhere else.',
            setup: S2_LOG, code: `grep Accepted lab/auth.log | awk '{print $10}' | sort | uniq -c` },
          { t: 'choice', q: 'Your account’s security page lists a signed-in device you don’t recognise. What do you do first?',
            opts: ['Sign that device out, and change the password', 'Wait to see whether it appears again', 'Delete the account', 'Turn your own phone off'], a: 0,
            why: 'Cut off the access, then lock the door. The next lesson covers the rest of the list.' },
          { t: 'code', q: 'Using lab/auth.log, show how many successful log-ins came from each address.', starter: ``, setup: S2_LOG,
            alt: `printf 'Dec  6 21:00:00 sshd: Accepted password for sam from 198.51.100.200\\n' >> lab/auth.log`,
            hint: '`grep Accepted lab/auth.log`, piped into `awk \'{print $10}\'`, then `sort`, then `uniq -c`.',
            sol: `grep Accepted lab/auth.log | awk '{print $10}' | sort | uniq -c` }
        ]
      },
      {
        id: 'sc8l2', title: 'What to do, and in what order', blurb: 'A plan for a bad day',
        steps: [
          { t: 'learn', h: 'Don’t panic, and don’t wait',
            md: 'If an account has been broken into, the order matters. From a device you trust, change the password and sign out every other session. Turn on a second factor. Check the recovery email and phone number, and look for forwarding rules. Then change the password anywhere else you used the old one.\n\nIf money is involved, ring your bank first of all. Then report it. In the UK that’s Report Fraud, at reportfraud.police.uk.' },
          { t: 'order', norun: true, q: 'Your email has been broken into. Put the response in order.',
            lines: ['Change the password, from a device you trust', 'Sign out every other session', 'Turn on a second factor', 'Check recovery details and forwarding rules', 'Change the same password everywhere else it was used', 'Warn your contacts'],
            why: 'Lock them out first, then close the routes back in, then deal with the damage. Your contacts need warning because the next scam will arrive in your name.' },
          { t: 'choice', q: 'Why change the password from a device you trust, and not from the one you think is infected?',
            opts: ['Malware on that device could capture the new password', 'The infected device can’t reach the internet', 'Passwords can only be changed from a phone', 'The service blocks password changes from laptops'], a: 0,
            why: 'If something on the device is recording what you type, a new password typed there is stolen at once.' },
          { t: 'learn', h: 'Something running that shouldn’t be',
            md: 'On a computer, the equivalent of a stranger signed in is a program you didn’t start. This one is using nearly all the processor, and runs from a hidden folder in the temporary directory, which is where unwanted programs like to live.\n\nStop it, and then remove what it ran from, or it may simply be started again.',
            setup: S2_ROGUE, code: `ps aux\nls -la /tmp\nkill 4100\nrm -r /tmp/.cache\nps aux` },
          { t: 'choice', q: 'After removing malware from a computer, when is it safe to trust that computer fully again?',
            opts: ['After wiping it and reinstalling the system', 'As soon as the program is deleted', 'After restarting it twice', 'Once the fan goes quiet'], a: 0,
            why: 'You can’t know what else was changed while someone else had control. For a serious infection, professionals rebuild the machine and restore the data from backup.' },
          { t: 'choice', q: 'You’ve lost £300 to a scam. Besides your bank, who should hear about it in the UK?',
            opts: ['Report Fraud, the national reporting service', 'Nobody: small amounts aren’t worth reporting', 'The scammer, to ask for it back', 'Your broadband provider'], a: 0,
            why: 'Reports are how patterns are spotted and scams shut down. There’s no shame in it: fraud is the most common crime in the country.' },
          { t: 'code', q: 'A program called /tmp/.cache/update.sh is using nearly all the processor, and you didn’t start it. Stop it, and remove the hidden folder it runs from.', starter: ``, setup: S2_ROGUE,
            hint: '`ps aux` shows its process ID in the second column. `kill` that number, then `rm -r /tmp/.cache`.',
            sol: `ps aux\nkill 4100\nrm -r /tmp/.cache` }
        ]
      },
      {
        id: 'sc8l3', title: 'Build: recover from a break-in', blurb: 'Three stages: evidence, containment, clean-up', build: true,
        steps: [
          { t: 'learn', h: 'Someone got in',
            md: 'This machine has been broken into. An attacker guessed a password, logged in, and left a program running. You’ll respond the way professionals do: save the evidence before touching anything, cut off the attacker, and then clean up.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: S2_INC, code: `grep Accepted lab/auth.log\nps aux` },
          { t: 'code', q: 'Stage 1. Evidence first. Save every line of lab/auth.log that mentions the address 203.0.113.50 into a file called evidence.txt.', starter: ``, setup: S2_INC,
            hint: '`grep 203.0.113.50 lab/auth.log > evidence.txt`.',
            sol: `grep 203.0.113.50 lab/auth.log > evidence.txt` },
          { t: 'code', carry: true, q: 'Stage 2. Contain it. Stop the attacker’s program, which is process 4100. Then set up the firewall: deny everything from 203.0.113.50, allow port 22, and switch it on. The deny goes first, because ufw reads its rules from the top and the first that matches wins.', setup: S2_INC,
            starter: `grep 203.0.113.50 lab/auth.log > evidence.txt\n`,
            hint: '`kill 4100`, `sudo ufw deny from 203.0.113.50`, `sudo ufw allow 22`, then `sudo ufw enable`.',
            sol: `grep 203.0.113.50 lab/auth.log > evidence.txt\nkill 4100\nsudo ufw deny from 203.0.113.50\nsudo ufw allow 22\nsudo ufw enable` },
          { t: 'code', carry: true, show: true, q: 'Stage 3. Clean up. Remove the hidden folder the program ran from, /tmp/.cache. Then show the firewall’s status.', setup: S2_INC,
            starter: `grep 203.0.113.50 lab/auth.log > evidence.txt\nkill 4100\nsudo ufw deny from 203.0.113.50\nsudo ufw allow 22\nsudo ufw enable\n`,
            hint: '`rm -r /tmp/.cache`, then `sudo ufw status`.',
            sol: `grep 203.0.113.50 lab/auth.log > evidence.txt\nkill 4100\nsudo ufw deny from 203.0.113.50\nsudo ufw allow 22\nsudo ufw enable\nrm -r /tmp/.cache\nsudo ufw status`,
            why: 'That completes Level 2. Evidence, containment and clean-up, in that order. On a real machine the last steps would be a new password from a clean device, and a rebuild from backup. You now know how attacks work, how to stop most of them, and what to do about the rest.' }
        ]
      }
    ]
  }
);
