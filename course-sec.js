/* Ethical hacking, Level 1. Defensive by design: how attacks work in outline, the law, and how to spot and fix weaknesses.
   Every task runs on the learner's own practice machine (sim-sh.js, world 'sec'). No attack tools, payloads or exploit code. See NOTES.md. */
var SC_RULES = `printf 'RULES FOR THIS LAB\\nIn scope: this practice machine, and nothing else.\\nOut of scope: every other device and every website.\\nPermission: given in writing by the owner.\\n' > lab/rules.txt`;
var SC_COMMON = `printf '123456\\npassword\\nqwerty\\nsunshine\\nletmein\\nfootball\\niloveyou\\ndragon\\nmonkey\\nabc123\\n' > lab/common.txt`;
var SC_AUTH = `printf 'Dec  6 02:10:41 sshd: Failed password for root from 203.0.113.50\\nDec  6 02:10:43 sshd: Failed password for root from 203.0.113.50\\nDec  6 02:10:44 sshd: Failed password for admin from 203.0.113.50\\nDec  6 02:10:46 sshd: Failed password for root from 203.0.113.50\\nDec  6 02:10:47 sshd: Failed password for sam from 203.0.113.50\\nDec  6 02:10:49 sshd: Failed password for root from 203.0.113.50\\nDec  6 07:58:12 sshd: Failed password for sam from 192.168.1.51\\nDec  6 07:58:20 sshd: Accepted password for sam from 192.168.1.51\\nDec  6 11:31:05 sshd: Failed password for root from 198.51.100.200\\nDec  6 11:31:09 sshd: Failed password for root from 198.51.100.200\\n' > lab/auth.log`;
var SC_PERMS = `echo "echo Deploying the site" > lab/deploy.sh\nchmod 777 lab/deploy.sh\necho "api-key: not-a-real-key-4f9a" > lab/keys.txt\nchmod 666 lab/keys.txt`;
var SC_DL = `mkdir -p lab/downloads\ncd lab/downloads\necho "photo editor, version 2" > editor.txt\necho "music player, version 5" > player.txt\necho "echo Installing the update" > update.sh\nsha256sum * > ../published.txt\necho "echo Copying your files somewhere else" >> update.sh`;
var SC_SERVER = `sim service vsftpd 21 on\nsim upgrades curl openssl sudo`;
var SC_CTF = `mkdir lab/ctf\necho "Nothing to see here." > lab/ctf/readme.txt\necho "The flag is in vault.b64. It was shifted 13 letters, then encoded." > lab/ctf/.hint\necho "synt{nfx_svefg_gura_grfg}" | base64 > lab/ctf/vault.b64`;
var COURSE_SEC = {
  id: 'sec', lang: 'sec', name: 'Ethical hacking', file: 'security.sh', main: 'terminal',
  says: 'Think like an attacker, so you can defend',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'sc1', title: 'The mindset',
      lessons: [
        {
          id: 'sc1l1', title: 'What ethical hackers do', blurb: 'Finding weaknesses before someone else does',
          steps: [
            { t: 'learn', h: 'Breaking things, by invitation',
              md: 'A hacker is someone who works out how to make a system do something its makers never intended. An ethical hacker does that with the owner’s permission, and then tells the owner, so that the weakness gets fixed before a criminal finds it.\n\nIt’s a real job with several names. Penetration testers are hired to attack a system and write up what they find. Red teams play the attacker, blue teams defend, and bug bounty hunters are paid by companies for each flaw they report.' },
            { t: 'choice', q: 'What makes a hacker an ethical one?',
              opts: ['They have the owner’s permission, and report what they find', 'They only attack big companies', 'They never use the flaws they find for money', 'They only look, and never change anything'], a: 0,
              why: 'Permission first, and a report afterwards. Looking without permission is still breaking in.' },
            { t: 'learn', h: 'What security protects', fig: 'cia',
              md: 'Security comes down to three promises. Confidentiality: only the right people can read it. Integrity: nobody has changed it without leave. Availability: it’s there when it’s needed.\n\nEvery attack breaks at least one of them, and every defence protects at least one.' },
            { t: 'choice', q: 'Ransomware scrambles a hospital’s files so that staff can’t open them. Which promise is broken first?',
              opts: ['Availability', 'Confidentiality', 'Integrity', 'None of the three'], a: 0,
              why: 'The records are still there, but nobody can use them. If the attackers also copied the files, confidentiality is broken too.' },
            { t: 'choice', q: 'A shop’s customer list is copied and posted online. Which promise is broken?',
              opts: ['Confidentiality', 'Integrity', 'Availability', 'All three at once'], a: 0,
              why: 'The shop still has its list, unchanged. What’s lost is the secrecy.' },
            { t: 'learn', h: 'Thinking like an attacker',
              md: 'Builders ask, “How should this work?” Attackers ask, “How could this go wrong?” Learning to ask the second question is most of the skill.\n\nThree questions start any security review. What are we protecting? Who might want it? How could they get it? This course practises all of that on a lab machine that’s yours to test. Its commands print the parts that matter, so real ones often show a few more details.',
              setup: SC_RULES, code: `ls lab\ncat lab/readme.txt` },
            { t: 'code', q: 'Before testing anything, a professional reads the rules. Read the file rules.txt in the lab folder.', starter: ``, setup: SC_RULES,
              hint: '`cat lab/rules.txt`.',
              sol: `cat lab/rules.txt` }
          ]
        },
        {
          id: 'sc1l2', title: 'Permission and the law', blurb: 'The line you never cross',
          steps: [
            { t: 'learn', h: 'Permission is the whole difference',
              md: 'The same skills are a career with permission, and a crime without it. In the UK, the Computer Misuse Act 1990 makes it an offence to access a computer without authorisation. That holds even if you only looked, changed nothing and meant well. Most countries have a law like it.\n\nGood intentions are not a defence. “I was only checking it was secure” has ended in a criminal record more than once.' },
            { t: 'choice', q: 'You notice that your gym’s website shows other members’ details if you change a number in the address. What should you do?',
              opts: ['Stop there, and tell the gym what you saw', 'Try more numbers, to see how bad it is', 'Download a few records as proof', 'Post about it, so that members are warned'], a: 0,
              why: 'You came across it by accident, which is fine. Testing further without permission is not, however kind the motive.' },
            { t: 'learn', h: 'Scope: what you may test',
              md: 'Permission from the owner comes in writing, and it has edges. The scope says exactly which systems may be tested, when, and how. Anything outside it is as off limits as if you had no permission at all.\n\nIf you find something outside the scope, you stop and ask.',
              setup: SC_RULES, code: `cat lab/rules.txt` },
            { t: 'choice', q: 'You’re hired to test a company’s website. Along the way you see that its email server looks weak, and email isn’t in your scope. What now?',
              opts: ['Leave it alone, and mention it to the client', 'Test it quickly, since you’re already there', 'Test it, but leave it out of the report', 'Wait until the job ends, then test it'], a: 0,
              why: 'The client can widen the scope if they want it tested. Until they do, you have no permission for it.' },
            { t: 'learn', h: 'Where to practise, legally',
              md: 'There’s no need to touch anyone else’s systems to learn. You can practise on machines you own, on labs built to be attacked, in capture-the-flag competitions, and in bug bounty programmes that publish their rules.\n\nWell-known practice sites include TryHackMe, Hack The Box, OverTheWire, picoCTF and PortSwigger’s Web Security Academy.' },
            { t: 'choice', q: 'Which of these is legal without asking anyone?',
              opts: ['Attacking a practice lab that was built for it', 'Testing a neighbour’s Wi-Fi to show them it’s weak', 'Guessing a friend’s password as a joke', 'Scanning your college’s network for homework'], a: 0,
              why: 'The lab’s owner has given everyone permission. In the other three the owner hasn’t, and friendship doesn’t count as authorisation.' },
            { t: 'type', q: 'One word: what must you have from the owner before you test a system?', answers: ['permission', 'Permission', 'authorisation', 'Authorisation', 'authorization', 'Authorization', 'consent', 'Consent'],
              why: 'Permission, in writing, with a clear scope. Everything else in this course rests on it.' },
            { t: 'code', q: 'Show only the lines of lab/rules.txt that mention scope, whether or not the word has a capital letter.', starter: ``, setup: SC_RULES,
              alt: `echo "Scope may only be changed by the owner." >> lab/rules.txt`,
              must: [[/\bgrep\b/, 'Use `grep` to pick the lines out.']],
              hint: '`grep -i scope lab/rules.txt`. The `-i` ignores capitals.',
              sol: `grep -i scope lab/rules.txt` }
          ]
        },
        {
          id: 'sc1l3', title: 'Attack surface', blurb: 'Every door an attacker could try',
          steps: [
            { t: 'learn', h: 'Count the doors',
              md: 'A system’s attack surface is everything an attacker could reach: open ports, user accounts, installed software, and the people who use it. The smaller it is, the less there is to defend.\n\nStart with the ports. Each listening service is a door. `ss -tlnp` lists them on your own machine.',
              code: `ss -tlnp` },
            { t: 'choice', q: 'Why does a careful administrator switch off services nobody uses?',
              opts: ['Each one is another way in that has to be defended', 'Unused services slow the network down', 'They use up IP addresses', 'Services wear out if they’re left running'], a: 0,
              why: 'A service that isn’t running can’t be attacked. Removing what you don’t need is the cheapest defence there is.' },
            { t: 'learn', h: 'Accounts are doors too',
              md: 'The file `/etc/passwd` lists every account on a Linux machine. Most belong to services and can’t log in: their lines end in nologin. The ones that end in a shell, such as `/bin/bash`, belong to people.\n\nEvery account that can log in is one more password that might be guessed.',
              code: `cat /etc/passwd\ngrep bash /etc/passwd` },
            { t: 'choice', q: 'A colleague left the company a year ago, and their account is still active. Why does that matter?',
              opts: ['Nobody is watching it, so misuse would go unnoticed', 'It uses up disk space', 'It slows down logging in for everyone else', 'The account’s files will start to go out of date'], a: 0,
              why: 'Forgotten accounts are a favourite way in. Removing them when people leave is basic housekeeping.' },
            { t: 'learn', h: 'Old software has known holes',
              md: 'When a flaw is found in a program, it’s published with a number, a CVE, along with the fix. From that day, anyone can look up exactly what’s wrong with the old version.\n\nSo software that’s waiting for an update is a hole that the whole world can read about. This machine has three.',
              code: `apt list --upgradable` },
            { t: 'choice', q: 'Why is an unpatched machine more at risk the day after a fix comes out?',
              opts: ['The flaw is now public, and the machine still has it', 'The update makes old versions stop working', 'Attackers are told which machines haven’t updated', 'The fix slows down unpatched machines'], a: 0,
              why: 'The fix tells attackers where the flaw is. The gap between a fix coming out and you installing it is when you’re most exposed.' },
            { t: 'code', q: 'Count how many accounts on this machine can log in with the bash shell.', starter: ``,
              alt: `echo "guest:x:1001:1001:Guest:/home/guest:/bin/bash" >> /etc/passwd`,
              must: [[/\bgrep\b|\bwc\b/, 'Let a command do the counting: `grep -c` counts matching lines.']],
              hint: '`grep -c bash /etc/passwd`.',
              sol: `grep -c bash /etc/passwd` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'sc2', title: 'Secrets',
      lessons: [
        {
          id: 'sc2l1', title: 'Passwords', blurb: 'How they fail, and what works',
          steps: [
            { t: 'learn', h: 'How passwords get broken',
              md: 'Attackers rarely guess one password at a time by hand. They try the most common passwords against many accounts. They take passwords leaked from one site and try them on others. And when they get hold of a file of scrambled passwords, they let a computer try billions of guesses.\n\nSites defend against the first by refusing passwords that are on the common list.',
              setup: SC_COMMON, code: `head -n 5 lab/common.txt\ngrep -n sunshine lab/common.txt` },
            { t: 'choice', q: 'Which of these is the hardest for a computer to guess?',
              opts: ['correct-walrus-teapot-violin', 'P@ssw0rd!', 'Tr0ub4dor&3', 'qwertyuiop123456789'], a: 0, mono: true,
              why: 'Length beats cleverness, as long as the length isn’t a pattern. Guessing programs already know about swapping letters for symbols, and about running along the keyboard. Four random words give far more combinations.' },
            { t: 'learn', h: 'One breach, many accounts',
              md: 'When a website is breached, its users’ email addresses and passwords often end up for sale. Attackers then try each pair on banks, shops and email providers. It works because people reuse passwords.\n\nThe defence is a different password for every site, kept in a password manager, so that one leak costs you one account.' },
            { t: 'choice', q: 'A forum you joined years ago is breached. You used the same password for your email. What’s the real danger?',
              opts: ['Someone signs in to your email with it', 'The forum will send you spam', 'Your forum posts become public', 'Your computer will get a virus'], a: 0,
              why: 'Email is the worst account to lose, because password reset links for everything else are sent to it.' },
            { t: 'learn', h: 'A second lock',
              md: 'Multi-factor authentication, MFA, asks for something more than the password: a code from an app, a tap on your phone, or a small hardware key. A stolen password is then not enough.\n\nCodes sent by text message are the weakest kind, because a phone number can be taken over. An authenticator app or a hardware key is stronger, and passkeys do away with the password altogether.' },
            { t: 'choice', q: 'Which second factor resists attack best?',
              opts: ['A hardware security key', 'A code sent by text message', 'A second password', 'Your mother’s maiden name'], a: 0,
              why: 'A key has to be physically present, and it checks that the site is the real one. A second thing you know is not a second factor.' },
            { t: 'choice', q: 'The UK’s National Cyber Security Centre gives simple advice for making a password. What is it?',
              opts: ['Use three random words', 'Change it every month', 'Use at least one symbol and one capital', 'Use a name and a year you’ll remember'], a: 0,
              why: 'Three random words are long, hard to guess and possible to remember. Forcing regular changes just leads people to add a 1 to the end.' },
            { t: 'code', q: 'A sign-up form should refuse common passwords. Check whether monkey is on the list in lab/common.txt: show the matching line with its line number.', starter: ``, setup: SC_COMMON,
              alt: `printf 'trustno1\\nmonkey\\n' > lab/common.txt`,
              hint: '`grep -n monkey lab/common.txt`. The `-n` adds the line number.',
              sol: `grep -n monkey lab/common.txt` }
          ]
        },
        {
          id: 'sc2l2', title: 'Hashing', blurb: 'A fingerprint that can’t be reversed',
          steps: [
            { t: 'learn', h: 'One-way scrambling', fig: 'hash-enc',
              md: 'A hash function turns any data into a short, fixed-length fingerprint. The same input always gives the same fingerprint, and there’s no way to work backwards from the fingerprint to the input.\n\n`sha256sum` uses one called SHA-256. Change a single letter, and the whole fingerprint changes.',
              code: `echo "hello" | sha256sum\necho "hellp" | sha256sum` },
            { t: 'choice', q: 'Two files have exactly the same SHA-256 hash. What can you say about them?',
              opts: ['They have the same contents', 'They’re about the same size', 'They were made by the same person', 'They have the same name'], a: 0,
              why: 'In practice, matching hashes mean matching contents. That’s what makes a hash useful for checking a file.' },
            { t: 'learn', h: 'Has this file been changed?',
              md: 'Software makers publish the hash of each download. Work out the hash of your copy and compare. If they differ, the file was damaged on the way, or someone has tampered with it.\n\nHere one extra line is enough to change the fingerprint completely.',
              code: `sha256sum notes.txt\necho "one more line" >> notes.txt\nsha256sum notes.txt` },
            { t: 'choice', q: 'The hash of a program you downloaded doesn’t match the one on the maker’s website. What should you do?',
              opts: ['Not run it, and download it again from the official site', 'Run it once, to see whether it works', 'Rename it, and check the hash again', 'Trust it, as long as the file size looks right'], a: 0,
              why: 'A mismatch means your copy isn’t the file the maker published. That’s the integrity promise from the first lesson, checked by hand.' },
            { t: 'learn', h: 'Why sites should never know your password',
              md: 'A careful site doesn’t store your password. It stores a hash of it. When you sign in, it hashes what you typed and compares the two. If the site’s database is stolen, the thieves get fingerprints, not passwords.\n\nTwo extras make that much stronger. A salt is a random value added to each password before hashing, so that two people with the same password get different hashes. And password hashes such as Argon2 and bcrypt are slow on purpose, which makes mass guessing cost too much.' },
            { t: 'choice', q: 'A website emails you your old password when you say you’ve forgotten it. What does that tell you?',
              opts: ['It stores passwords in a form it can read, which is unsafe', 'It has excellent customer service for users', 'It uses a very strong hash', 'Your account has been taken over'], a: 0,
              why: 'A hash can’t be turned back, so a site that can show you your password isn’t hashing it. Use a password there that you use nowhere else.' },
            { t: 'code', q: 'Print the SHA-256 fingerprint of the file lab/readme.txt, ready to compare with a published one.', starter: ``,
              alt: `echo "An extra rule." >> lab/readme.txt`,
              hint: '`sha256sum lab/readme.txt`.',
              sol: `sha256sum lab/readme.txt` }
          ]
        },
        {
          id: 'sc2l3', title: 'Encoding is not encryption', blurb: 'Scrambled-looking isn’t the same as secret',
          steps: [
            { t: 'learn', h: 'Base64 looks secret, and isn’t',
              md: 'Base64 rewrites data using only letters, digits and a few symbols, so that it can travel through systems built for plain text. It looks scrambled. But there’s no key: anyone can turn it straight back.\n\nThat’s encoding. It changes how data looks, and protects nothing.',
              code: `echo "Meet at noon" | base64\necho "TWVldCBhdCBub29uCg==" | base64 -d` },
            { t: 'choice', q: 'A settings file holds a password in base64. How well is it protected?',
              opts: ['Not at all: anyone can decode it', 'Well, as long as the file is long', 'Well, unless the attacker knows the key', 'Completely: base64 can’t be reversed'], a: 0,
              why: 'There is no key. Spotting “hidden” secrets like this one is among the first things a security tester checks for.' },
            { t: 'learn', h: 'A cipher from ancient Rome',
              md: 'A cipher scrambles a message using a key. Julius Caesar shifted each letter along the alphabet by a fixed number of places. `tr` can do the same: this shifts by 13, a version known as ROT13.\n\nIt’s a real cipher, and a hopeless one. There are only 25 possible shifts, so trying them all takes seconds.',
              code: `echo "hello" | tr "a-z" "n-za-m"\necho "uryyb" | tr "a-z" "n-za-m"` },
            { t: 'choice', q: 'Why is a Caesar cipher easy to break?',
              opts: ['There are so few possible keys that you can try them all', 'It only works on short messages', 'The key is sent along with the message', 'It leaves the vowels unchanged'], a: 0,
              why: 'A cipher’s strength comes from the number of possible keys. Modern ones such as AES have at least 2 to the power of 128, far too many for anyone ever to try them all.' },
            { t: 'learn', h: 'Real encryption',
              md: 'Modern encryption, such as AES, can’t be undone without the key, even by someone who knows exactly how it works. The secret is the key and never the method.\n\nThe padlock in your browser means two things: the connection is encrypted, and the site has proved it owns that address. It doesn’t mean the site is honest. Scam sites have padlocks too.' },
            { t: 'choice', q: 'What does the padlock in a browser’s address bar promise?',
              opts: ['The connection is encrypted, and the site owns that address', 'The site has been checked and is safe to buy from', 'The site can’t see what you type', 'The site holds no viruses'], a: 0,
              why: 'It protects the journey, and says nothing about who’s at the far end. Always read the address itself.' },
            { t: 'code', q: 'Someone has “hidden” a password by encoding it into the file lab/secret.b64. Show how little that protects it: decode it.', starter: ``,
              setup: `echo "swordfish-42" | base64 > lab/secret.b64`,
              alt: `echo "walrus-teapot-9" | base64 > lab/secret.b64`,
              hint: '`base64 -d lab/secret.b64`. The `-d` is for decode.',
              sol: `base64 -d lab/secret.b64` }
          ]
        },
        {
          id: 'sc2l4', title: 'Build: check your downloads', blurb: 'Three stages, one tampered file caught', build: true,
          steps: [
            { t: 'learn', h: 'Which file has been changed?',
              md: 'Three files have arrived in a downloads folder. The maker’s published fingerprints are in a file called published.txt, one folder up. One download has been altered on the way.\n\nYou’ll find it the way professionals do: hash every file, and compare. It’s built in three stages, and your commands carry over from each stage to the next.',
              setup: SC_DL, code: `ls\ncat ../published.txt` },
            { t: 'code', q: 'Stage 1. You’re in the downloads folder. Work out the SHA-256 fingerprint of every file in it, and save them all into a file called mine.txt, one folder up.', starter: ``, setup: SC_DL,
              hint: 'A star stands for every file here, and two dots mean the folder above: `sha256sum * > ../mine.txt`.',
              sol: `sha256sum * > ../mine.txt` },
            { t: 'code', carry: true, show: true, q: 'Stage 2. Compare the two lists. Join published.txt and mine.txt together, sort the lines, and show only the lines that appear once. A file with matching fingerprints appears twice, so it drops out.', setup: SC_DL,
              starter: `sha256sum * > ../mine.txt\n`,
              hint: '`cat ../published.txt ../mine.txt | sort | uniq -u`. The `-u` keeps only lines that aren’t repeated.',
              sol: `sha256sum * > ../mine.txt\ncat ../published.txt ../mine.txt | sort | uniq -u` },
            { t: 'code', carry: true, q: 'Stage 3. The file update.sh has two different fingerprints, so it isn’t what the maker published. Make a folder called quarantine, one folder up, and move update.sh into it.', setup: SC_DL,
              starter: `sha256sum * > ../mine.txt\ncat ../published.txt ../mine.txt | sort | uniq -u\n`,
              hint: '`mkdir ../quarantine`, then `mv update.sh ../quarantine/`.',
              sol: `sha256sum * > ../mine.txt\ncat ../published.txt ../mine.txt | sort | uniq -u\nmkdir ../quarantine\nmv update.sh ../quarantine/`,
              why: 'You never had to read the file to know it couldn’t be trusted. The fingerprint was enough. Package managers such as `apt` make this same check on everything they install.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'sc3', title: 'Systems and people',
      lessons: [
        {
          id: 'sc3l1', title: 'Least privilege', blurb: 'Give everything the least access that works',
          steps: [
            { t: 'learn', h: 'No more than the job needs',
              md: 'The principle of least privilege says that every user and every program should have only the access its job needs. When an account is taken over, the attacker gets whatever that account could do. The less that is, the smaller the damage.\n\nIt’s why you work as an ordinary user and borrow root’s powers with `sudo` for one command at a time.',
              code: `whoami\nid` },
            { t: 'choice', q: 'A web server program only needs to read the site’s files. Which account should it run as?',
              opts: ['An account of its own that can only read those files', 'Root, so that nothing ever blocks it', 'The administrator’s own account', 'Whichever account started it most recently'], a: 0,
              why: 'If the web server is ever taken over, the attacker is stuck inside an account that can do almost nothing.' },
            { t: 'learn', h: 'Finding files that anyone can change',
              md: 'Permissions that are too generous are among the most common weaknesses on a real system. A file that any user can write to can be changed by any account that gets taken over.\n\n`find` can hunt for them. `-perm -o+w` means “others have write permission”.',
              setup: SC_PERMS, code: `find lab -type f -perm -o+w\nls -l lab` },
            { t: 'choice', q: 'Which of these is the most dangerous file to leave writable by everyone?',
              opts: ['A script that root runs every night', 'A text file of meeting notes', 'A photo in a shared folder', 'An empty file in the temporary folder'], a: 0,
              why: 'Whoever can edit that script decides what root does tonight. Anything that runs with more power than you have needs the tightest permissions.' },
            { t: 'learn', h: 'Tightening them',
              md: 'A script that everyone runs and only its owner changes is `755`. A file of secrets that only its owner may read is `600`.\n\nRun the search again afterwards. A fix that hasn’t been checked isn’t finished.',
              setup: SC_PERMS, code: `chmod 755 lab/deploy.sh\nchmod 600 lab/keys.txt\nfind lab -type f -perm -o+w\nls -l lab` },
            { t: 'blank', q: 'Let only the owner read and write a file of secrets', code: `chmod ___ lab/keys.txt`, gaps: ['600'],
              opts: ['600', '644', '666', '777'],
              why: '6 is read plus write for the owner. The two zeros give the group and everyone else nothing.' },
            { t: 'code', q: 'Two files in the lab folder can be changed by any user. Fix them: deploy.sh should be 755, and keys.txt should be 600.', starter: ``, setup: SC_PERMS,
              hint: '`chmod 755 lab/deploy.sh`, then `chmod 600 lab/keys.txt`.',
              sol: `chmod 755 lab/deploy.sh\nchmod 600 lab/keys.txt` }
          ]
        },
        {
          id: 'sc3l2', title: 'Reading the logs', blurb: 'Spot an attack in the record',
          steps: [
            { t: 'learn', h: 'The machine keeps a diary',
              md: 'A system writes down what happens to it. The log of log-in attempts is where a defender looks first. Each line has a time, the program that wrote it, and what happened.\n\nThis lab copy is short, and its lines are trimmed: a real one adds the machine’s name, a process number and a port. A real log also runs to thousands of lines a day, which is why you search it and don’t read it.',
              setup: SC_AUTH, code: `tail -n 4 lab/auth.log` },
            { t: 'learn', h: 'Pick out the failures',
              md: 'One failed log-in is someone mistyping. Look at the times and the address on these, though: six failures from the same place in eight seconds, against three different account names.',
              setup: SC_AUTH, code: `grep "Failed password" lab/auth.log` },
            { t: 'choice', q: 'What does a burst of failed log-ins from one address, against several account names, suggest?',
              opts: ['A program is guessing passwords', 'A member of staff has forgotten theirs', 'The log file has been damaged', 'The server’s clock is wrong'], a: 0,
              why: 'No person types six passwords in eight seconds. Any machine on the internet with a log-in port open sees this all day.' },
            { t: 'learn', h: 'Count by address',
              md: 'To see who’s responsible, pull out the address from each failure and tally them. The address is the tenth word on the line, and `awk` can print one word from each line.\n\nThen it’s the pipeline from the Linux course: sort, count, and sort the counts.',
              setup: SC_AUTH, code: `grep "Failed password" lab/auth.log | awk '{print $10}' | sort | uniq -c | sort -rn` },
            { t: 'choice', q: 'One address has made hundreds of failed attempts. Which response helps most?',
              opts: ['Block that address, and turn on MFA for log-ins', 'Delete the log so that it stops filling up', 'Change the server’s name', 'Restart the server'], a: 0,
              why: 'Blocking stops this attacker, and MFA makes a guessed password useless to the next one. Deleting the log destroys your evidence.' },
            { t: 'choice', q: 'In the log, sam fails once from 192.168.1.51 and succeeds eight seconds later. What’s the likeliest story?',
              opts: ['Sam mistyped the password the first time', 'An attacker guessed Sam’s password on the second try', 'Two people share Sam’s account', 'The log has recorded the same line twice'], a: 0,
              why: 'One miss and then a success, from a home address, is ordinary. Reading a log well means telling the normal from the odd.' },
            { t: 'code', q: 'Show a tally of failed log-ins for each address in lab/auth.log, with the busiest address first.', starter: ``, setup: SC_AUTH,
              alt: `printf 'Dec  6 12:00:01 sshd: Failed password for root from 198.51.100.200\\nDec  6 12:00:02 sshd: Failed password for root from 198.51.100.200\\nDec  6 12:00:03 sshd: Failed password for root from 198.51.100.200\\nDec  6 12:00:04 sshd: Failed password for root from 198.51.100.200\\nDec  6 12:00:05 sshd: Failed password for root from 198.51.100.200\\n' >> lab/auth.log`,
              hint: 'Start with `grep "Failed password" lab/auth.log`. Pipe it into `awk \'{print $10}\'`, then `sort`, then `uniq -c`, then `sort -rn`.',
              sol: `grep "Failed password" lab/auth.log | awk '{print $10}' | sort | uniq -c | sort -rn` }
          ]
        },
        {
          id: 'sc3l3', title: 'Phishing', blurb: 'When the target is a person',
          steps: [
            { t: 'learn', h: 'The easiest way in is to ask',
              md: 'Most break-ins don’t start with clever code. They start with a message that persuades someone to hand over a password or open a file. That’s phishing, and the wider craft of tricking people is called social engineering.\n\nThe messages lean on the same few levers: hurry, fear, authority and reward. “Your account will be closed today” is built to stop you thinking.' },
            { t: 'choice', q: 'Why do phishing messages so often say you must act within the hour?',
              opts: ['People in a hurry check less carefully', 'The links stop working after an hour', 'Email providers delete slow replies', 'It’s a legal requirement for account notices'], a: 0,
              why: 'Urgency is the lever. A real bank would rather you took your time.' },
            { t: 'learn', h: 'Reading a web address',
              md: 'The part of an address that matters is the name just before the first single slash. Read it from right to left. In `https://loop.example.account-check.example/login` the site is account-check.example. The “loop.example” at the front is decoration that anyone can add to their own address.\n\nA link’s visible text can say anything at all. Only the address it leads to counts.' },
            { t: 'choice', q: 'Loop’s real site is loop.example. Which of these addresses belongs to Loop?', mono: true,
              opts: ['https://accounts.loop.example/login', 'https://loop.example.login-help.example', 'https://loop-example.login.example', 'https://login.example/loop.example'], a: 0,
              why: 'Only the first ends in loop.example before the slash. In the others, loop.example is a decoy inside someone else’s address.' },
            { t: 'spot', q: 'Loop’s real addresses end in loop.example. Tap the line that shows this email didn’t come from Loop.',
              code: `From: accounts@l00p-pay.example\nSubject: Your December invoice\nHi Sam, your invoice is ready.\nThanks, the Loop team`, a: 1,
              why: 'The sender’s address uses zeros in place of the letter o, on a different domain altogether. Look-alike names such as this one are registered by the thousand.' },
            { t: 'spot', q: 'Tap the line with a link that doesn’t go where it claims.',
              code: `From: accounts@loop.example\nSubject: Confirm your details\nHi Sam, please sign in here:\nloop.example.confirm-now.example\nThanks, the Loop team`, a: 4,
              why: 'The link’s real site is confirm-now.example. Notice that the From line looked right: sender addresses can be forged, so a good-looking one proves nothing.' },
            { t: 'choice', q: 'An email from your manager asks you to buy gift cards urgently and send the codes. What’s the right move?',
              opts: ['Check with them another way, such as a phone call', 'Reply to the email to ask whether it’s real', 'Buy one card first, to test it', 'Forward it to the whole team as a warning'], a: 0,
              why: 'Replying only reaches whoever sent it. Use a channel the attacker doesn’t control, and report the message to whoever looks after security.' },
            { t: 'choice', q: 'You typed your password into a page, and then realised it was fake. What should you do first?',
              opts: ['Change that password, and anywhere else you’ve used it', 'Wait to see whether anything odd happens', 'Clear your browser’s history', 'Delete the email'], a: 0,
              why: 'Speed matters, because stolen passwords are used within minutes. Then tell whoever runs the account. Reporting a slip quickly is what professionals do.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'sc4', title: 'Defence and practice',
      lessons: [
        {
          id: 'sc4l1', title: 'When data becomes instructions', blurb: 'The idea behind injection, and the fix',
          steps: [
            { t: 'learn', h: 'The oldest flaw on the web',
              md: 'Imagine a clerk who reads forms aloud to a robot. The form says “Name:”, and someone writes “Sam, and also unlock the safe”. If the robot can’t tell the form’s own words from the visitor’s, it unlocks the safe.\n\nThat’s injection. A program builds a command by gluing in text that a user typed, and the typed text ends up being treated as part of the command. It has been on lists of the worst web flaws for over twenty years, and at the top of several.' },
            { t: 'choice', q: 'What’s the root cause of an injection flaw?',
              opts: ['Text from a user is treated as part of a command', 'The server is too slow to check its input', 'The user’s password is too short', 'The website doesn’t use HTTPS'], a: 0,
              why: 'Data and instructions got mixed. Every form of injection, in databases, shells and web pages, is that one mistake.' },
            { t: 'learn', h: 'See it happen, harmlessly',
              md: 'The shell has the same weakness, and you can watch it on your own machine. A variable holds a file name with a space in it. Used bare, the shell splits it at the space and sees two names, so the data has changed what the command does.\n\nInside double quotes, the value stays one piece of data.',
              code: `name="summer plans.txt"\ntouch $name\nls\ntouch "$name"\nls` },
            { t: 'choice', q: 'Why did `touch $name` make two files?',
              opts: ['The shell split the value at its space into two words', 'The command was run twice by the shell', 'File names can’t contain spaces', 'The variable held two values at once'], a: 0,
              why: 'Without quotes, the value was pasted into the command and read as part of it. The quotes keep it as data.' },
            { t: 'learn', h: 'The fix in a database',
              md: 'A database query built by gluing strings together has the same flaw: whatever is typed becomes part of the query.\n\nThe fix is called a parameterised query. The query is written once, with a placeholder, and the typed text is handed over separately. The database then knows it’s only ever data, whatever it contains.',
              norun: true, code: `# Unsafe: typed text is glued in\nq = "SELECT * FROM users"\nq = q + " WHERE id='" + text + "'"\n\n# Safe: the text travels separately\nq = "SELECT * FROM users"\nq = q + " WHERE id=?"\nrun(q, [text])` },
            { t: 'spot', q: 'Tap the line that glues typed text into the query.',
              code: `text = form_field("id")\nq = "SELECT * FROM users"\nq = q + " WHERE id='" + text + "'"\nrows = run(q)`, a: 3,
              why: 'The typed text is joined straight into the query. It should be a placeholder, with the text passed separately.' },
            { t: 'choice', q: 'Besides parameterised queries, what else limits the damage of an injection flaw?',
              opts: ['Giving the database account only the access it needs', 'Hiding the name of the database', 'Making the form harder to find', 'Using longer table names that are hard to guess'], a: 0,
              why: 'Least privilege again. If the website’s account can only read one table, that’s all a flaw can expose.' },
            { t: 'fix', q: 'This should make one file called quarterly report.txt, and it makes two. Fix it.', starter: `name="quarterly report.txt"\ntouch $name`,
              hint: 'Put double quotes around the variable where it’s used: `touch "$name"`.',
              sol: `name="quarterly report.txt"\ntouch "$name"` }
          ]
        },
        {
          id: 'sc4l2', title: 'Hardening a machine', blurb: 'Updates, services and a firewall',
          steps: [
            { t: 'learn', h: 'First, the updates',
              md: 'Hardening means shrinking the attack surface of a machine. The first job is always the same: install the updates, because they close holes that are already public.\n\n`sudo apt update` fetches the list of what’s new. `sudo apt upgrade` installs it.',
              setup: SC_SERVER, code: `apt list --upgradable\nsudo apt update\nsudo apt upgrade\napt list --upgradable` },
            { t: 'choice', q: 'Which single habit closes the most known holes?',
              opts: ['Installing updates promptly', 'Changing the machine’s name', 'Restarting every night', 'Using a dark desktop theme'], a: 0,
              why: 'Many real break-ins use flaws that already had a fix available. Turning on automatic updates is the best single setting there is.' },
            { t: 'learn', h: 'Then, the services',
              md: 'This machine is running an FTP server, vsftpd, that nobody uses. FTP is an old way to move files, and it sends passwords unencrypted.\n\n`systemctl stop` halts a service now. `systemctl disable` stops it coming back when the machine restarts. You need both.',
              setup: SC_SERVER, code: `ss -tlnp\nsudo systemctl stop vsftpd\nsudo systemctl disable vsftpd\nss -tlnp` },
            { t: 'blank', q: 'Stop a service from starting when the machine boots', code: `sudo systemctl ___ vsftpd`, gaps: ['disable'],
              opts: ['disable', 'stop', 'status', 'remove'],
              why: '`stop` only lasts until the next restart. `disable` makes it permanent.' },
            { t: 'learn', h: 'Last, the firewall',
              md: 'A firewall decides which ports the outside world may reach. Ubuntu’s is called `ufw`. Once enabled, it blocks every incoming connection except the ones you’ve allowed.\n\nAllow what you need first, and then switch it on. On a remote server, doing it the other way round locks you out.',
              code: `sudo ufw allow 22\nsudo ufw enable\nsudo ufw status` },
            { t: 'choice', q: 'On a remote server, why allow port 22 before enabling the firewall?',
              opts: ['So that your own remote log-in isn’t cut off', 'Because port 22 can’t be blocked', 'Because the firewall won’t start with no rules', 'So that the updates can still download'], a: 0,
              why: 'SSH is how you reach the server. Block it, and the only way back in is a trip to the machine itself.' },
            { t: 'code', q: 'This machine runs an FTP service, vsftpd, that nobody needs. Stop it now, and make sure it won’t start again when the machine restarts.', starter: ``, setup: SC_SERVER,
              hint: '`sudo systemctl stop vsftpd`, then `sudo systemctl disable vsftpd`.',
              sol: `sudo systemctl stop vsftpd\nsudo systemctl disable vsftpd` }
          ]
        },
        {
          id: 'sc4l3', title: 'Build: lock down a server', blurb: 'Three stages, from exposed to hardened', build: true,
          steps: [
            { t: 'learn', h: 'A server fresh from the box',
              md: 'You’ve been handed a new server and asked to make it safe before it goes live. It has updates waiting, a service running that nobody asked for, and no firewall.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
              setup: SC_SERVER, code: `apt list --upgradable\nss -tlnp\nsudo ufw status` },
            { t: 'code', q: 'Stage 1. Install the updates that are waiting. Refresh the list first, then upgrade.', starter: ``, setup: SC_SERVER,
              hint: '`sudo apt update`, then `sudo apt upgrade`.',
              sol: `sudo apt update\nsudo apt upgrade` },
            { t: 'code', carry: true, q: 'Stage 2. Nobody needs the FTP service, vsftpd. Stop it, and stop it coming back after a restart.', setup: SC_SERVER,
              starter: `sudo apt update\nsudo apt upgrade\n`,
              hint: '`sudo systemctl stop vsftpd`, then `sudo systemctl disable vsftpd`.',
              sol: `sudo apt update\nsudo apt upgrade\nsudo systemctl stop vsftpd\nsudo systemctl disable vsftpd` },
            { t: 'code', carry: true, show: true, q: 'Stage 3. Set up the firewall. Allow port 22 so that remote log-in still works, switch the firewall on, and show its status.', setup: SC_SERVER,
              starter: `sudo apt update\nsudo apt upgrade\nsudo systemctl stop vsftpd\nsudo systemctl disable vsftpd\n`,
              hint: '`sudo ufw allow 22`, then `sudo ufw enable`, then `sudo ufw status`.',
              sol: `sudo apt update\nsudo apt upgrade\nsudo systemctl stop vsftpd\nsudo systemctl disable vsftpd\nsudo ufw allow 22\nsudo ufw enable\nsudo ufw status`,
              why: 'Updates in, an unused door closed, and a firewall in front of the rest. Those three steps stop the great majority of everyday attacks.' }
          ]
        },
        {
          id: 'sc4l4', title: 'Capture the flag', blurb: 'A puzzle, and where to go next',
          steps: [
            { t: 'learn', h: 'How people practise',
              md: 'A capture-the-flag contest, a CTF, is a set of puzzles built to be broken. Each one hides a flag, a string that looks like `flag{some_words}`, and finding it proves you solved the puzzle.\n\nThere’s a small one in the lab folder, and it’s in scope. It needs three things you’ve learnt: hidden files, base64 and a letter shift.',
              setup: SC_CTF, code: `ls lab/ctf\ncat lab/ctf/readme.txt` },
            { t: 'code', q: 'The readme isn’t much help. Look for a hidden file in lab/ctf, and read it.', starter: ``, setup: SC_CTF,
              hideGoal: true,
              hint: '`ls -a lab/ctf` shows files whose names start with a dot. Then `cat` the one you find.',
              sol: `ls -a lab/ctf\ncat lab/ctf/.hint` },
            { t: 'code', q: 'The hint says the flag was encoded last. Undo that step: decode lab/ctf/vault.b64.', starter: ``, setup: SC_CTF,
              hideGoal: true,
              hint: '`base64 -d lab/ctf/vault.b64`.',
              sol: `base64 -d lab/ctf/vault.b64` },
            { t: 'code', q: 'Nearly there. The letters are still shifted by 13. Decode the file again, and pipe the result through `tr` to shift them back.', starter: `base64 -d lab/ctf/vault.b64`, setup: SC_CTF,
              hideGoal: true,
              hint: 'Add a pipe and the shift from the encoding lesson: `base64 -d lab/ctf/vault.b64 | tr "a-z" "n-za-m"`.',
              sol: `base64 -d lab/ctf/vault.b64 | tr "a-z" "n-za-m"`,
              why: 'You found a hidden file, undid an encoding and broke a weak cipher, all on a machine you had permission to test. The flag says the rest.' },
            { t: 'learn', h: 'Where to go next',
              md: 'The next step is practice on purpose-built labs. OverTheWire’s Bandit game teaches the Linux command line through puzzles like that one. TryHackMe and Hack The Box have guided rooms, picoCTF is aimed at beginners, and PortSwigger’s Web Security Academy covers web flaws in depth. All are legal, and most are free to start.\n\nTwo books are worth knowing. “Linux Basics for Hackers” by OccupyTheWeb builds the foundations. “The Cuckoo’s Egg” by Clifford Stoll is the true story of an astronomer who tracked an intruder through his logs.' },
            { t: 'choice', q: 'You’ve finished this course and want to practise further. Which is the right next step?',
              opts: ['Work through a practice lab that was built to be attacked', 'Try what you’ve learnt on a small local website', 'Test your own workplace over the weekend, as a surprise', 'Look for flaws in a friend’s online accounts'], a: 0,
              why: 'Practice labs give you permission by design. Your workplace might well say yes, and you still have to ask first, in writing.' }
          ]
        }
      ]
    }
  ]
};
