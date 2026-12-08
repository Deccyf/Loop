# Checks that the running projects (ext-zzyours.js) can really be done in the Playground's practice machines and databases:
# a model answer for each stage is run, and must finish without an error.   python3 t_project.py [-v]
import sys
from playwright.sync_api import sync_playwright
from shot import new, URL, errs
V = '-v' in sys.argv
RUNS = [
 ('git', 'Git: all four stages', '''git init
echo "Tea: boil the water, add a tea bag" > tea.txt
git add tea.txt
git commit -m "Add the tea recipe"
git log --oneline
git status
echo "Add milk last" >> tea.txt
git diff
git add tea.txt
git commit -m "Say when the milk goes in"
echo "oops" >> tea.txt
git restore tea.txt
git status
git switch -c toast
echo "Toast: bread, then heat" > toast.txt
git add toast.txt
git commit -m "Add the toast recipe"
git switch main
git merge toast
git log --oneline
git remote add origin https://github.com/sam/recipes.git
git remote -v
git push -u origin main
echo "Butter it" >> toast.txt
git add toast.txt
git commit -m "Butter the toast"
git status
''', ['nothing to commit', 'origin', 'ahead']),
 ('sh', 'Linux: all four stages', '''pwd
ls -a
cat notes.txt
mkdir recipes
touch recipes/notes.txt
cp todo.txt recipes/
mv recipes/todo.txt recipes/jobs.txt
rm todo.txt
ls recipes
grep -i "a" notes.txt
grep -i "a" notes.txt | wc -l
grep -i "a" notes.txt > found.txt
cat found.txt
echo 'echo "Good morning"' > hello.sh
echo 'date' >> hello.sh
ls -l hello.sh
chmod +x hello.sh
ls -l hello.sh
./hello.sh
''', ['jobs.txt', 'Good morning', 'rwx']),
 ('net', 'Networking: stages one and two', '''ip addr
ping -c 2 192.168.1.1
ping -c 2 1.1.1.1
nslookup loop.example
curl -I http://loop.example
''', ['192.168.1.', 'HTTP/']),
 ('sec', 'Ethical hacking: stages two to four', '''sha256sum notes.txt
echo "one more line" >> notes.txt
sha256sum notes.txt
grep "sshd" /var/log/auth.log
grep "sshd" /var/log/auth.log | wc -l
grep "sudo" /var/log/auth.log
ss -tlnp
sudo ufw status
''', ['notes.txt', 'LISTEN', 'COMMAND=', 'Status:']),
 ('sql', 'SQL: stage one', 'SELECT title, price FROM games WHERE price < 10;', ['title']),
 ('sql', 'SQL: stage two', 'SELECT title, price, price * 1.2 AS with_tax FROM games ORDER BY price DESC LIMIT 3;', ['with_tax']),
 ('sql', 'SQL: stage three', 'SELECT genre, COUNT(*) AS games, AVG(price) AS average FROM games GROUP BY genre HAVING COUNT(*) > 1;', ['genre']),
 ('sql', 'SQL: stage four', 'SELECT games.title, studios.name FROM games JOIN studios ON games.studio_id = studios.id ORDER BY studios.name;', ['name']),
 ('tsql', 'SQL Server: stage one', 'SELECT TOP 3 title, year AS [Release year] FROM games ORDER BY year DESC;', ['Release year']),
 ('tsql', 'SQL Server: stage two', "DECLARE @limit DECIMAL(6,2) = 15;\nDECLARE @n INT;\nSELECT @n = COUNT(*) FROM games WHERE price <= @limit;\nIF @n > 3\n  PRINT 'Plenty to choose from';\nELSE\n  PRINT 'Slim pickings';", ['Plenty']),
 ('tsql', 'SQL Server: stage three', "DECLARE @limit DECIMAL(6,2) = 15;\nSELECT title, price INTO #cheap FROM games WHERE price <= @limit;\nSELECT title, price FROM #cheap ORDER BY price;", ['title']),
 ('tsql', 'SQL Server: stage four', "CREATE PROCEDURE Shortlist @limit DECIMAL(6,2)\nAS\nBEGIN\n  SELECT title, price FROM games WHERE price <= @limit ORDER BY price;\nEND;\nGO\nEXEC Shortlist @limit = 10;\nEXEC Shortlist @limit = 30;", ['title']),
 # ── the stages for the later levels (ext-zzyours2.js) ──
 ('sql', 'SQL: stages five to eight', """SELECT s.name, g.title FROM studios AS s LEFT JOIN games AS g ON g.studio_id = s.id ORDER BY s.name;
SELECT title FROM games WHERE title LIKE '%the%';
SELECT title, CASE WHEN price < 10 THEN 'budget' WHEN price < 30 THEN 'standard' ELSE 'premium' END AS band FROM games;
SELECT title, price FROM games WHERE price > (SELECT AVG(price) FROM games);
WITH a AS (SELECT AVG(price) AS p FROM games) SELECT title, price FROM games, a WHERE price > a.p;
CREATE TABLE reviews (id INTEGER PRIMARY KEY, reviewer TEXT NOT NULL, game_id INTEGER NOT NULL REFERENCES games(id), score INTEGER CHECK (score BETWEEN 1 AND 5), comment TEXT);
INSERT INTO reviews (reviewer, game_id, score, comment) VALUES ('Sam', 1, 5, 'Great'), ('Ann', 2, 3, 'Fine'), ('Bo', 1, 4, 'Good');
SELECT r.reviewer, g.title, r.score FROM reviews AS r JOIN games AS g ON g.id = r.game_id;""", ['band', 'reviewer']),
 ('sql', 'SQL: stages nine to twelve', """SELECT title, genre, price, RANK() OVER (PARTITION BY genre ORDER BY price DESC) AS place FROM games;
SELECT sold_on, copies, SUM(copies) OVER (ORDER BY sold_on, id) AS so_far FROM sales;
SELECT title FROM (SELECT title FROM games ORDER BY price DESC LIMIT 3) UNION SELECT title FROM (SELECT title FROM games ORDER BY year DESC LIMIT 3);
SELECT name FROM studios AS s WHERE EXISTS (SELECT 1 FROM games AS g WHERE g.studio_id = s.id AND g.price < 10);
CREATE VIEW game_sales AS SELECT g.title, s.name AS studio, COALESCE(SUM(x.copies), 0) AS copies FROM games AS g JOIN studios AS s ON s.id = g.studio_id LEFT JOIN sales AS x ON x.game_id = g.id GROUP BY g.id;
SELECT * FROM game_sales ORDER BY copies DESC LIMIT 5;
BEGIN;
UPDATE games SET price = price * 1.1 WHERE genre = 'Puzzle';
SELECT title, price FROM games WHERE genre = 'Puzzle';
ROLLBACK;
SELECT title, price FROM games WHERE genre = 'Puzzle';""", ['place', 'so_far', 'studio']),
 ('sql', 'SQL: stages thirteen to sixteen', """SELECT strftime('%Y-%m', sold_on) AS month, SUM(copies) AS copies FROM sales GROUP BY month ORDER BY month;
SELECT title, ROUND(price * 1.2) AS with_tax FROM games;
SELECT genre, SUM(CASE WHEN year < 2015 THEN 1 ELSE 0 END) AS older, SUM(CASE WHEN year >= 2015 THEN 1 ELSE 0 END) AS newer, ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM games), 1) AS share FROM games GROUP BY genre;
SELECT x.sold_on, g.title, s.name FROM sales AS x JOIN games AS g ON g.id = x.game_id JOIN studios AS s ON s.id = g.studio_id;
SELECT a.title AS one, b.title AS other FROM games AS a JOIN games AS b ON a.studio_id = b.studio_id AND a.id < b.id;
SELECT g.genre, SUM(x.copies) AS copies, SUM(x.copies * g.price) AS money FROM sales AS x JOIN games AS g ON g.id = x.game_id WHERE x.sold_on >= '2024-03-01' AND x.sold_on < '2024-04-01' GROUP BY g.genre ORDER BY money DESC;""", ['2024-01', 'share', 'other', 'money']),
 ('sql', 'SQL: stages seventeen to twenty', """CREATE TABLE reviewers (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE reviews (id INTEGER PRIMARY KEY, reviewer_id INTEGER NOT NULL REFERENCES reviewers(id), game_id INTEGER NOT NULL REFERENCES games(id), score INTEGER);
INSERT INTO reviewers (name) VALUES ('Sam'), ('Ann');
INSERT INTO reviews (reviewer_id, game_id, score) VALUES (1, 1, 5), (2, 1, 3), (1, 2, 4);
SELECT w.name, g.title, r.score FROM reviews AS r JOIN reviewers AS w ON w.id = r.reviewer_id JOIN games AS g ON g.id = r.game_id;
EXPLAIN QUERY PLAN SELECT title FROM games WHERE studio_id = 2;
CREATE INDEX idx_games_studio ON games (studio_id);
EXPLAIN QUERY PLAN SELECT title FROM games WHERE studio_id = 2;
CREATE TABLE price_log (game_id INTEGER, old_price INTEGER, new_price INTEGER);
CREATE TRIGGER log_price AFTER UPDATE OF price ON games BEGIN INSERT INTO price_log VALUES (OLD.id, OLD.price, NEW.price); END;
UPDATE games SET price = price + 1 WHERE id = 1;
UPDATE games SET title = title WHERE id = 2;
SELECT * FROM price_log;
WITH m AS (SELECT s.name, SUM(x.copies * g.price) AS money FROM studios AS s JOIN games AS g ON g.studio_id = s.id JOIN sales AS x ON x.game_id = g.id GROUP BY s.id)
SELECT name, money, RANK() OVER (ORDER BY money DESC) AS place, ROUND(100.0 * money / SUM(money) OVER (), 1) AS share, LAG(money) OVER (ORDER BY money DESC) - money AS gap FROM m ORDER BY place;""", ['idx_games_studio', 'old_price', 'gap']),
 ('tsql', 'SQL Server: stages five and six', "WITH totals AS (SELECT game_id, SUM(copies) AS copies FROM sales GROUP BY game_id)\nSELECT g.title, t.copies, ROW_NUMBER() OVER (ORDER BY t.copies DESC) AS place FROM totals AS t JOIN games AS g ON g.id = t.game_id;\nGO\nBEGIN TRY\n  BEGIN TRANSACTION;\n  UPDATE games SET price = price - 2 WHERE id = 1;\n  UPDATE games SET price = price + 2 WHERE id = 2;\n  COMMIT;\nEND TRY\nBEGIN CATCH\n  ROLLBACK;\n  PRINT ERROR_MESSAGE();\nEND CATCH;", ['place']),
 ('tsql', 'SQL Server: stages seven and eight', "CREATE VIEW GameList AS SELECT g.title, g.price, s.name AS studio FROM games AS g JOIN studios AS s ON s.id = g.studio_id;\nGO\nCREATE INDEX IX_games_genre ON games (genre);\nGO\nSELECT title FROM games WHERE genre = 'Puzzle';\nSELECT TOP 2 title, studio FROM GameList;\nGO\nCREATE PROCEDURE GenreReport @genre NVARCHAR(30) = NULL, @rows INT OUTPUT\nAS\nBEGIN\n  SELECT title, genre, price FROM games WHERE @genre IS NULL OR genre = @genre;\n  SET @rows = @@ROWCOUNT;\nEND;\nGO\nDECLARE @n INT;\nEXEC GenreReport @rows = @n OUTPUT;\nPRINT @n;\nEXEC GenreReport @genre = 'Puzzle', @rows = @n OUTPUT;\nPRINT @n;", ['studio', '8']),
 ('tsql', 'SQL Server: stages nine and ten', "SELECT genre, SUM(CASE WHEN price < 10 THEN 1 ELSE 0 END) AS cheap, SUM(CASE WHEN price >= 10 THEN 1 ELSE 0 END) AS dear FROM games GROUP BY genre;\nSELECT s.name FROM studios AS s WHERE NOT EXISTS (SELECT 1 FROM games AS g JOIN sales AS x ON x.game_id = g.id WHERE g.studio_id = s.id);\nSELECT title, price FROM (SELECT TOP 3 title, price FROM games ORDER BY price DESC) AS a\nUNION ALL\nSELECT title, price FROM (SELECT TOP 3 title, price FROM games ORDER BY price) AS b;\nSELECT g.title, g.price FROM games AS g JOIN studios AS s ON s.id = g.studio_id WHERE s.country = 'Japan';\nUPDATE g SET g.price = g.price + 1 FROM games AS g JOIN studios AS s ON s.id = g.studio_id WHERE s.country = 'Japan';", ['cheap']),
 ('tsql', 'SQL Server: stages eleven and twelve', "CREATE TABLE stock (game_id INT PRIMARY KEY REFERENCES games(id), level INT NOT NULL CHECK (level >= 0));\nGO\nMERGE stock AS t\nUSING (SELECT 1 AS game_id, 5 AS level) AS s ON t.game_id = s.game_id\nWHEN MATCHED THEN UPDATE SET level = s.level\nWHEN NOT MATCHED THEN INSERT (game_id, level) VALUES (s.game_id, s.level);\nSELECT * FROM stock;\nGO\nWITH m AS (SELECT DATEFROMPARTS(YEAR(sold_on), MONTH(sold_on), 1) AS month, SUM(copies) AS copies FROM sales GROUP BY DATEFROMPARTS(YEAR(sold_on), MONTH(sold_on), 1))\nSELECT month, copies, copies - LAG(copies) OVER (ORDER BY month) AS change FROM m ORDER BY month;\nSELECT COUNT(*) AS march FROM sales WHERE sold_on >= '2024-03-01' AND sold_on < '2024-04-01';", ['level', 'change', 'march']),
 ('sh', 'Linux: stages five to eight', """cat > count.sh << 'END'
#!/bin/bash
if [ ! -d "$1" ]; then
  echo "No such folder: $1"
  exit 1
fi
n=0
for f in "$1"/*; do
  echo "$f"
  n=$((n + 1))
done
echo "$n files"
END
chmod +x count.sh
./count.sh documents
./count.sh nowhere
sed 's/the/THE/g' todo.txt | awk '{ print NR ". " $0 }' > numbered.txt
cat numbered.txt
groups
systemctl status ssh
journalctl -u ssh -n 3
(crontab -l 2>/dev/null; echo "0 7 * * * /home/sam/count.sh /home/sam/documents") | crontab -
crontab -l
mkdir -p backups
tar -czf backups/documents.tar.gz documents
tar -tzf backups/documents.tar.gz
du -sh backups""", ['files', 'No such folder', '1. ', 'count.sh /home/sam/documents', 'documents/']),
 ('sh', 'Linux: stages nine to twelve', """cat > tidy.sh << 'END'
#!/bin/bash
set -e
backup() {
  mkdir -p backups
  tar -czf backups/documents.tar.gz documents
  echo "Backed up"
}
list() {
  ls backups
}
case "$1" in
  backup) backup ;;
  list) list ;;
  *) echo "Usage: tidy.sh backup|list" ;;
esac
END
chmod +x tidy.sh
./tidy.sh backup
./tidy.sh list
./tidy.sh dance
find ~ -name "*.txt"
find documents -name "*.txt" -exec cp {} backups/ \\;
ls backups
ln -s projects/site site
ls -l site
mkdir -p bin
cp tidy.sh bin/tidy
export PATH="$PATH:$HOME/bin"
tidy list
sleep 300 &
jobs
kill %1
systemctl list-units
systemctl is-enabled ssh""", ['Backed up', 'Usage', 'site ->', 'ssh.service']),
 ('net', 'Networking: stages six to twelve (ten is on paper)', """dig loop.example A
dig loop.example MX
curl -v https://loop.example 2>&1 | head -8
sudo ufw status verbose
sudo ufw allow 22/tcp
sudo ufw enable
sudo ufw status verbose
ping -c 10 192.168.1.1
(crontab -l 2>/dev/null; echo "*/5 * * * * ping -c 1 192.168.1.1") | crontab -
crontab -l
cat /etc/resolv.conf
dig loop.example
dig loop.example
hostname
cat /etc/hosts
ip route
ip neigh
ss -tlnp
sudo ufw allow from 192.168.1.0/24 to any port 8000""", ['MX', 'Status:', 'packet loss', '*/5', 'nameserver', 'default via', 'LISTEN']),
 ('sec', 'Ethical hacking: stages six, eight, eleven and twelve', """tar -czf lab.tar.gz lab
tar -tzf lab.tar.gz
grep -v nologin /etc/passwd
grep "Failed password" /var/log/auth.log | awk '{ print $11 }' | sort | uniq -c
grep "Accepted" /var/log/auth.log
grep "sudo" /var/log/auth.log
ss -tlnp
sha256sum notes.txt
echo "x" >> notes.txt
sha256sum notes.txt
grep "Failed password" /var/log/auth.log | awk '{ print $11 }' | sort | uniq -c > baseline.txt
ss -tlnp >> baseline.txt
cat baseline.txt""", ['lab/', 'Accepted', 'LISTEN', 'notes.txt']),
]
ok = bad = 0
with sync_playwright() as p:
    b, pg, logs = new(p)
    pg.goto(URL); pg.wait_for_timeout(1200)
    for lang, name, code, want in RUNS:
        r = pg.evaluate("async ([l, c]) => { const r = await window.__loop.run(l, c, {}); return { err: r.err || '', out: String(r.screen || r.out || '') + ' ' + JSON.stringify(r.parts || '') }; }", [lang, code])
        missing = [w for w in want if w not in r['out']]
        good = not r['err'] and not missing and 'command not found' not in r['out'] and 'not a git command' not in r['out']
        if good: ok += 1; print('PASS ' + name)
        else: bad += 1; print('FAIL ' + name + ' :: ' + (r['err'] or ('missing ' + str(missing))) + ' :: ' + r['out'][-600:].replace('\n', ' | '))
        if V: print(r['out'][:1500])
    b.close()
print('%d pass, %d fail' % (ok, bad))
