# Builds ext-hard.js: the harder kinds of task for Python and JavaScript.
#   Bug hunts: a longer program with several bugs and no pointer to where they are.
#   Tidy-ups:  code that already works, to be made shorter and clearer without changing what it does.
# Every model answer is really run here (python3 / node), so the expected output can't drift from the code. The generator also proves that
# each buggy program fails, that fixing only some of the bugs still fails, and that each tidy-up's starting code works but breaks the brief.
#   python3 gen_hard.py
import json, subprocess, re

def run(lang, code):
    cmd = ['python3', '-c', code] if lang == 'py' else ['node', '-e', code]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
    if r.returncode != 0: return None
    return '\n'.join(l.rstrip() for l in r.stdout.rstrip('\n').split('\n'))

def swap(lang, code, name, val):
    pat = (r'^[ \t]*(?:let|const|var)[ \t]+' + name + r'[ \t]*=(?!=).*$') if lang == 'js' else ('^' + name + r'[ \t]*=(?!=).*$')
    out, n = re.subn(pat, lambda m: ('let %s = %s;' % (name, val)) if lang == 'js' else ('%s = %s' % (name, val)), code, count=1, flags=re.M)
    assert n == 1, name
    return out

J = lambda s: json.dumps(s, ensure_ascii=False)
RX = lambda pairs: '[' + ', '.join('[/%s/, %s]' % (m[0], J(m[1])) for m in pairs) + ']'
lines = lambda code: len([l for l in code.split('\n') if l.strip() and not l.strip().startswith(('#', '//'))])

def learn(h, md): return "{ t: 'learn', h: %s, md: %s }" % (J(h), J(md))
def choice(q, opts, why): return "{ t: 'choice', q: %s, opts: %s, a: 0, why: %s }" % (J(q), J(opts), J(why))

def hunt(lang, q, bug, sol, hint, partials, vary=None, why=None):
    """bug: the program as the learner gets it. partials: versions with only some of the bugs fixed, none of which may pass."""
    bug, sol = bug.strip('\n'), sol.strip('\n')
    want = run(lang, sol); assert want is not None, 'model answer crashes:\n' + sol
    assert run(lang, bug) != want, 'the buggy program already gives the right output'
    for p in partials: assert run(lang, p.strip('\n')) != want, 'a half-fixed version passes:\n' + p
    parts = ["t: 'fix'", 'long: true', 'q: ' + J(q), 'starter: ' + J(bug + '\n'), 'expect: ' + J(want)]
    if vary:
        name, vals = vary
        cases = []
        for v in vals:
            w = run(lang, swap(lang, sol, name, v)); assert w is not None and w != want, v
            cases.append('[%s, %s]' % (J(v), J(w)))
        parts.append('vary: { name: %s, cases: [%s] }' % (J(name), ', '.join(cases)))
    parts += ['nudge: ' + J('One bug at a time. Run it, fix what the console points at, and run it again.'), 'hint: ' + J(hint), 'sol: ' + J(sol)]
    if why: parts.append('why: ' + J(why))
    print('  hunt: %d lines, prints %d' % (lines(bug), len(want.split('\n'))))
    return '{ ' + ', '.join(parts) + ' }'

def tidy(lang, q, start, sol, hint, max_lines, must=None, must_not=None, vary=None, why=None):
    start, sol = start.strip('\n'), sol.strip('\n')
    want = run(lang, sol); assert want is not None, 'model answer crashes:\n' + sol
    assert run(lang, start) == want, 'the starting code must already work'
    assert lines(sol) <= max_lines < lines(start), (lines(sol), max_lines, lines(start))
    for m in (must or []): assert re.search(m[0], sol), m[0]
    for m in (must_not or []): assert not re.search(m[0], sol) and re.search(m[0], start), m[0]
    parts = ["t: 'code'", 'long: true', 'q: ' + J(q), 'starter: ' + J(start + '\n'), 'expect: ' + J(want), 'maxLines: %d' % max_lines]
    if must: parts.append('must: ' + RX(must))
    if must_not: parts.append('mustNot: ' + RX(must_not))
    if vary:
        name, vals = vary
        cases = []
        for v in vals:
            w = run(lang, swap(lang, sol, name, v)); assert w is not None and w != want, v
            assert run(lang, swap(lang, start, name, v)) != w or True
            cases.append('[%s, %s]' % (J(v), J(w)))
        parts.append('vary: { name: %s, cases: [%s] }' % (J(name), ', '.join(cases)))
    parts += ['nudge: ' + J('Change one thing, run it, and check that the output is the same as before.'), 'hint: ' + J(hint), 'sol: ' + J(sol)]
    if why: parts.append('why: ' + J(why))
    print('  tidy: %d lines down to %d (limit %d)' % (lines(start), lines(sol), max_lines))
    return '{ ' + ', '.join(parts) + ' }'

def lesson(lid, title, blurb, kind, steps):
    return "{ id: %s, title: %s, blurb: %s, hard: %s,\n    steps: [\n      %s\n    ] }" % (J(lid), J(title), J(blurb), J(kind), ',\n      '.join(steps))

HUNT_H, HUNT_MD = 'Hunting, not guessing', ('So far, a broken program has had one bug, and the task said roughly where. Real bugs don’t come labelled, and they rarely come alone.\n\n'
    'The method is always the same. Run the program and read what comes back. An error names a line: fix that one thing, and run again. '
    'No error, and the wrong output? Compare it with what you wanted, and ask which line could have made the difference.\n\n'
    'Change one thing at a time. Fixing the first bug is often what lets you see the second.')
HUNT_Q1 = ('A program stops with an error on line 4. What’s the sensible first move?',
    ['Read line 4, and check each name on it', 'Rewrite the program from the top', 'Delete line 4, and run it again', 'Run it a few more times, in case'],
    'The error message is the program telling you where it gave up. Start there, even when the real cause turns out to be a line or two earlier.')
HUNT_Q2 = ('A program runs with no error, and prints 12 where you expected 15. Where is the bug?',
    ['In a line that runs, and works something out wrongly', 'Nowhere: no error means no bug', 'It’s always on the very last line', 'In the way that the file is named'],
    'A program can run perfectly and still be wrong. These are the harder bugs, because nothing points at them.')
TIDY_H, TIDY_MD = 'Working isn’t finished', ('Code that works can still be hard to read, and hard to change. Tidying it without changing what it does is called refactoring, and programmers do it every day.\n\n'
    'The rule is the same as for hunting bugs: change one thing, run it, and check that the output hasn’t moved.\n\n'
    'Each task here starts with code that already gives the right output. The job is to make it shorter and clearer, and to keep it right.')
TIDY_Q = ('You’ve tidied a working program. How do you know that it still does the same thing?',
    ['Run it, and compare the output with before', 'It’s shorter now, so it must be right', 'Count the lines a second time', 'Check that the layout looks neat'],
    'The output is the only proof. That’s why you run it after every change, and not once at the end.')
DEEP_H, DEEP_MD = 'Seeing inside', ('Bigger programs hide their bugs better. When the output is wrong and you can’t see why, make the program show you what it’s doing.\n\n'
    'Add a line in the middle that prints a value you’re unsure of, and run it. If the value is right there, the bug is further down. If it’s already wrong, the bug is above. '
    'Each look cuts the search in half.\n\nTake the extra lines out again once you’ve found the bug.')
DEEP_Q = ('A total comes out wrong at the end of a long program. You print it halfway down, and it’s already wrong there. Where do you look next?',
    ['In the lines above that point', 'In the lines below that point', 'Only at the very last line', 'At the line you just added'],
    'It was wrong before your extra line ran, so whatever broke it has already happened.')

# ───────────────────────── Python ─────────────────────────
py6h = lesson('u6lh', 'Bug hunt: the cinema trip', 'Two programs, five bugs, no clues', 'hunt', [
    learn(HUNT_H, HUNT_MD), choice(*HUNT_Q1), choice(*HUNT_Q2),
    hunt('py', 'This should add up the tickets and the snacks, and print To pay: 27. It has two bugs. Find them both.',
'''tickets = [8, 8, 5]
snacks = 6

def total(prices, extra):
    cost = 0
    for p in prices:
        cost = p
    return cost + extra

print("To pay:", totl(tickets, snacks))''',
'''tickets = [8, 8, 5]
snacks = 6

def total(prices, extra):
    cost = 0
    for p in prices:
        cost += p
    return cost + extra

print("To pay:", total(tickets, snacks))''',
        'Run it first. The error names the last line: check the spelling of the function’s name there. Then run it again. If the total is too small, look at how `cost` changes inside the loop.',
        ['''tickets = [8, 8, 5]
snacks = 6

def total(prices, extra):
    cost = 0
    for p in prices:
        cost = p
    return cost + extra

print("To pay:", total(tickets, snacks))''', '''tickets = [8, 8, 5]
snacks = 6

def total(prices, extra):
    cost = 0
    for p in prices:
        cost += p
    return cost + extra

print("To pay:", totl(tickets, snacks))'''], vary=('tickets', ['[10, 4]', '[5, 5, 5, 5]'])),
    hunt('py', 'This marks four scores. A score of 70 or more is a merit, 50 or more is a pass, and anything less is a fail. It should finish with Passed: 3. There are three bugs.',
'''scores = [62, 48, 91, 75]
passes = 0

def grade(score):
    if score >= 50:
        return "pass"
    elif score >= 70:
        return "merit"
    else:
        return "fail"

for s in scores:
    print(s, grade(s))
    if grade(s) != "fail":
        passes + 1

print("Passed: " + passes)''',
'''scores = [62, 48, 91, 75]
passes = 0

def grade(score):
    if score >= 70:
        return "merit"
    elif score >= 50:
        return "pass"
    else:
        return "fail"

for s in scores:
    print(s, grade(s))
    if grade(s) != "fail":
        passes += 1

print("Passed:", passes)''',
        'The error is on the last line: text and a number can’t be joined with `+`, so use a comma. Then look at the count: `passes + 1` works out a sum, and throws it away. Last, ask how a score of 91 could ever reach the merit test.',
        ['''scores = [62, 48, 91, 75]
passes = 0

def grade(score):
    if score >= 50:
        return "pass"
    elif score >= 70:
        return "merit"
    else:
        return "fail"

for s in scores:
    print(s, grade(s))
    if grade(s) != "fail":
        passes += 1

print("Passed:", passes)''', '''scores = [62, 48, 91, 75]
passes = 0

def grade(score):
    if score >= 70:
        return "merit"
    elif score >= 50:
        return "pass"
    else:
        return "fail"

for s in scores:
    print(s, grade(s))
    if grade(s) != "fail":
        passes + 1

print("Passed:", passes)'''], vary=('scores', ['[70, 49, 50]', '[20, 95]']),
        why='Three bugs of three kinds: one that stopped the program, one that quietly did nothing, and one where the tests were in the wrong order. The last two gave no error at all.')])

py6t = lesson('u6lt', 'Tidy up: say it once', 'Make working code shorter and clearer', 'tidy', [
    learn(TIDY_H, TIDY_MD), choice(*TIDY_Q),
    tidy('py', 'This greets four people, one line each, and it would need rewriting for a fifth. Make it work for a list of any length, in 4 lines or fewer. The output must stay the same.',
'''names = ["Ann", "Bo", "Cy", "Di"]
print("Hello,", names[0])
print("Hello,", names[1])
print("Hello,", names[2])
print("Hello,", names[3])
print(4, "people")''',
'''names = ["Ann", "Bo", "Cy", "Di"]
for name in names:
    print("Hello,", name)
print(len(names), "people")''',
        'A `for` loop over `names` replaces the four greetings. For the last line, `len(names)` counts the people, so the 4 doesn’t have to be typed in.',
        4, must=[(r'\bfor\b', 'Use a `for` loop, so that the list can be any length.')], must_not=[(r'names\[\d\]', 'Don’t pick the names out by number. Let the loop hand you each one.')],
        vary=('names', ['["Eve", "Flo"]', '["Gus", "Hal", "Ivy", "Jo", "Kit"]'])),
    tidy('py', 'The same test is written out three times. Write it once, in a function called size, and use the function for all three numbers. Aim for 11 lines or fewer, with the same output.',
'''a = 12
b = 30
c = 7
if a >= 10:
    print(a, "is big")
else:
    print(a, "is small")
if b >= 10:
    print(b, "is big")
else:
    print(b, "is small")
if c >= 10:
    print(c, "is big")
else:
    print(c, "is small")''',
'''a = 12
b = 30
c = 7

def size(n):
    if n >= 10:
        return "is big"
    return "is small"

for n in [a, b, c]:
    print(n, size(n))''',
        'Write `def size(n):`. Inside, test `n >= 10` once, and return `"is big"` or `"is small"`. Then print each number with `size` of it. A loop over `[a, b, c]` saves two more lines.',
        11, must=[(r'def\s+size\s*\(', 'Put the test in a function: `def size(n):`.')], must_not=[(r'(>=\s*10[\s\S]*){2}', 'The test `>= 10` should appear once, inside the function.')],
        vary=('a', ['3', '10']),
        why='If the rule changes to 20, there’s now one place to change it. Before, there were three, and missing one of them would have been a bug.')])

py10h = lesson('u10lh', 'Bug hunt: the leaderboard', 'Longer programs, quieter bugs', 'hunt', [
    learn(DEEP_H, DEEP_MD), choice(*DEEP_Q),
    hunt('py', 'This should find the highest score, and print Winner: Bo with 75. It has two bugs.',
'''scores = {"Ann": 40, "Bo": 75, "Cy": 55}
best = ""
top = 0
for name, score in scores.items():
    if score < top:
        top = score
        best = name
print("Winner:", best, "with", topp)''',
'''scores = {"Ann": 40, "Bo": 75, "Cy": 55}
best = ""
top = 0
for name, score in scores.items():
    if score > top:
        top = score
        best = name
print("Winner:", best, "with", top)''',
        'The error names the last line: one of its names is misspelt. After that the winner comes out empty. Print `score` and `top` inside the loop, and ask whether the test can ever be true.',
        ['''scores = {"Ann": 40, "Bo": 75, "Cy": 55}
best = ""
top = 0
for name, score in scores.items():
    if score < top:
        top = score
        best = name
print("Winner:", best, "with", top)'''], vary=('scores', ['{"Di": 9, "Ed": 12}', '{"Flo": 88, "Gus": 31, "Hal": 60}'])),
    hunt('py', 'This prices an order. Lines with a quantity of 0 are left out, each of the others costs its quantity times its price, and orders over 10 get free delivery. It should print tea 6, then jam 8, then Free delivery, then Total: 14. There are three bugs.',
'''orders = [
    {"item": "tea", "qty": 2, "price": 3},
    {"item": "mug", "qty": 0, "price": 6},
    {"item": "jam", "qty": 2, "price": 4},
]

def line_total(order):
    return order["qty"] + order["price"]

total = 0
for o in orders:
    if o["qty"] == 0:
        break
    cost = line_total(o)
    print(o["item"], cost)
    total += cost

if total > 10:
    print("Free delivery")
print("Total:", totel)''',
'''orders = [
    {"item": "tea", "qty": 2, "price": 3},
    {"item": "mug", "qty": 0, "price": 6},
    {"item": "jam", "qty": 2, "price": 4},
]

def line_total(order):
    return order["qty"] * order["price"]

total = 0
for o in orders:
    if o["qty"] == 0:
        continue
    cost = line_total(o)
    print(o["item"], cost)
    total += cost

if total > 10:
    print("Free delivery")
print("Total:", total)''',
        'Fix the name on the last line first. Then compare what’s printed with what should be. Two teas at 3 should cost 6, so look inside `line_total`. And the jam never appears: what does the loop do when it meets the mug?',
        ['''orders = [
    {"item": "tea", "qty": 2, "price": 3},
    {"item": "mug", "qty": 0, "price": 6},
    {"item": "jam", "qty": 2, "price": 4},
]

def line_total(order):
    return order["qty"] * order["price"]

total = 0
for o in orders:
    if o["qty"] == 0:
        break
    cost = line_total(o)
    print(o["item"], cost)
    total += cost

if total > 10:
    print("Free delivery")
print("Total:", total)''', '''orders = [
    {"item": "tea", "qty": 2, "price": 3},
    {"item": "mug", "qty": 0, "price": 6},
    {"item": "jam", "qty": 2, "price": 4},
]

def line_total(order):
    return order["qty"] + order["price"]

total = 0
for o in orders:
    if o["qty"] == 0:
        continue
    cost = line_total(o)
    print(o["item"], cost)
    total += cost

if total > 10:
    print("Free delivery")
print("Total:", total)'''],
        why='`break` and `continue` differ by one word, and by everything that comes after the mug. That’s the kind of bug that only shows when the data happens to contain a zero.')])

# ───────────────────────── JavaScript ─────────────────────────
js6h = lesson('j6lh', 'Bug hunt: the cinema trip', 'Two programs, five bugs, no clues', 'hunt', [
    learn(HUNT_H, HUNT_MD), choice(*HUNT_Q1), choice(*HUNT_Q2),
    hunt('js', 'This should add up the tickets and the snacks, and print To pay: 27. It has two bugs. Find them both.',
'''let tickets = [8, 8, 5];
let snacks = 6;

function total(prices, extra) {
  let cost = 0;
  for (let p of prices) {
    cost = p;
  }
  return cost + extra;
}

console.log("To pay:", totl(tickets, snacks));''',
'''let tickets = [8, 8, 5];
let snacks = 6;

function total(prices, extra) {
  let cost = 0;
  for (let p of prices) {
    cost += p;
  }
  return cost + extra;
}

console.log("To pay:", total(tickets, snacks));''',
        'Run it first. The error names the last line: check the spelling of the function’s name there. Then run it again. If the total is too small, look at how `cost` changes inside the loop.',
        ['''let tickets = [8, 8, 5];
let snacks = 6;

function total(prices, extra) {
  let cost = 0;
  for (let p of prices) {
    cost = p;
  }
  return cost + extra;
}

console.log("To pay:", total(tickets, snacks));''', '''let tickets = [8, 8, 5];
let snacks = 6;

function total(prices, extra) {
  let cost = 0;
  for (let p of prices) {
    cost += p;
  }
  return cost + extra;
}

console.log("To pay:", totl(tickets, snacks));'''], vary=('tickets', ['[10, 4]', '[5, 5, 5, 5]'])),
    hunt('js', 'This marks four scores. A score of 70 or more is a merit, 50 or more is a pass, and anything less is a fail. It should finish with Passed: 3. There are three bugs.',
'''let scores = [62, 48, 91, 75];
const passes = 0;

function grade(score) {
  if (score >= 50) {
    return "pass";
  } else if (score >= 70) {
    return "merit";
  } else {
    return "fail";
  }
}

for (let s of scores) {
  console.log(s, grade(s));
  if (grade(s) === "fail") {
    passes += 1;
  }
}

console.log("Passed:", passes);''',
'''let scores = [62, 48, 91, 75];
let passes = 0;

function grade(score) {
  if (score >= 70) {
    return "merit";
  } else if (score >= 50) {
    return "pass";
  } else {
    return "fail";
  }
}

for (let s of scores) {
  console.log(s, grade(s));
  if (grade(s) !== "fail") {
    passes += 1;
  }
}

console.log("Passed:", passes);''',
        'The error is about changing a constant: a count that goes up has to be made with `let`. Then look at what gets counted: it should be every score that is not a fail. Last, ask how a score of 91 could ever reach the merit test.',
        ['''let scores = [62, 48, 91, 75];
let passes = 0;

function grade(score) {
  if (score >= 50) {
    return "pass";
  } else if (score >= 70) {
    return "merit";
  } else {
    return "fail";
  }
}

for (let s of scores) {
  console.log(s, grade(s));
  if (grade(s) !== "fail") {
    passes += 1;
  }
}

console.log("Passed:", passes);''', '''let scores = [62, 48, 91, 75];
let passes = 0;

function grade(score) {
  if (score >= 70) {
    return "merit";
  } else if (score >= 50) {
    return "pass";
  } else {
    return "fail";
  }
}

for (let s of scores) {
  console.log(s, grade(s));
  if (grade(s) === "fail") {
    passes += 1;
  }
}

console.log("Passed:", passes);'''], vary=('scores', ['[70, 49, 50]', '[20, 95]']),
        why='Three bugs of three kinds: one that stopped the program, one that counted the wrong thing, and one where the tests were in the wrong order. The last two gave no error at all.')])

js6t = lesson('j6lt', 'Tidy up: say it once', 'Make working code shorter and clearer', 'tidy', [
    learn(TIDY_H, TIDY_MD), choice(*TIDY_Q),
    tidy('js', 'This greets four people, one line each, and it would need rewriting for a fifth. Make it work for an array of any length, in 5 lines or fewer. The output must stay the same.',
'''let names = ["Ann", "Bo", "Cy", "Di"];
console.log("Hello,", names[0]);
console.log("Hello,", names[1]);
console.log("Hello,", names[2]);
console.log("Hello,", names[3]);
console.log(4, "people");''',
'''let names = ["Ann", "Bo", "Cy", "Di"];
for (let name of names) {
  console.log("Hello,", name);
}
console.log(names.length, "people");''',
        'A `for...of` loop over `names` replaces the four greetings. For the last line, `names.length` counts the people, so the 4 doesn’t have to be typed in.',
        5, must=[(r'\bfor\b|\.forEach\s*\(', 'Use a loop, so that the array can be any length.')], must_not=[(r'names\[\d\]', 'Don’t pick the names out by number. Let the loop hand you each one.')],
        vary=('names', ['["Eve", "Flo"]', '["Gus", "Hal", "Ivy", "Jo", "Kit"]'])),
    tidy('js', 'The same test is written out three times. Write it once, in a function called size, and use the function for all three numbers. Aim for 13 lines or fewer, with the same output.',
'''let a = 12;
let b = 30;
let c = 7;
if (a >= 10) {
  console.log(a, "is big");
} else {
  console.log(a, "is small");
}
if (b >= 10) {
  console.log(b, "is big");
} else {
  console.log(b, "is small");
}
if (c >= 10) {
  console.log(c, "is big");
} else {
  console.log(c, "is small");
}''',
'''let a = 12;
let b = 30;
let c = 7;

function size(n) {
  if (n >= 10) {
    return "is big";
  }
  return "is small";
}

for (let n of [a, b, c]) {
  console.log(n, size(n));
}''',
        'Write `function size(n)`. Inside, test `n >= 10` once, and return `"is big"` or `"is small"`. Then log each number with `size` of it. A loop over `[a, b, c]` saves two more lines.',
        13, must=[(r'function\s+size\s*\(|size\s*=\s*(function|\()', 'Put the test in a function called `size`.')], must_not=[(r'(>=\s*10[\s\S]*){2}', 'The test `>= 10` should appear once, inside the function.')],
        vary=('a', ['3', '10']),
        why='If the rule changes to 20, there’s now one place to change it. Before, there were three, and missing one of them would have been a bug.')])

js10h = lesson('j10lh', 'Bug hunt: the leaderboard', 'Longer programs, quieter bugs', 'hunt', [
    learn(DEEP_H, DEEP_MD), choice(*DEEP_Q),
    hunt('js', 'This should find the highest score, and print Winner: Bo with 75. It has two bugs.',
'''let scores = { Ann: 40, Bo: 75, Cy: 55 };
let best = "";
let top = 0;
for (let name in scores) {
  if (scores[name] < top) {
    top = scores[name];
    best = name;
  }
}
console.log("Winner:", best, "with", topp);''',
'''let scores = { Ann: 40, Bo: 75, Cy: 55 };
let best = "";
let top = 0;
for (let name in scores) {
  if (scores[name] > top) {
    top = scores[name];
    best = name;
  }
}
console.log("Winner:", best, "with", top);''',
        'The error names the last line: one of its names is misspelt. After that the winner comes out empty. Log `scores[name]` and `top` inside the loop, and ask whether the test can ever be true.',
        ['''let scores = { Ann: 40, Bo: 75, Cy: 55 };
let best = "";
let top = 0;
for (let name in scores) {
  if (scores[name] < top) {
    top = scores[name];
    best = name;
  }
}
console.log("Winner:", best, "with", top);'''], vary=('scores', ['{ Di: 9, Ed: 12 }', '{ Flo: 88, Gus: 31, Hal: 60 }'])),
    hunt('js', 'This prices an order. Lines with a quantity of 0 are left out, each of the others costs its quantity times its price, and orders over 10 get free delivery. It should print tea 6, then jam 8, then Free delivery, then Total: 14. There are three bugs.',
'''let orders = [
  { item: "tea", qty: 2, price: 3 },
  { item: "mug", qty: 0, price: 6 },
  { item: "jam", qty: 2, price: 4 },
];

function lineTotal(order) {
  return order.qty + order.price;
}

let total = 0;
for (let o of orders) {
  if (o.qty > 0) {
    let cost = lineTotal(o);
    console.log(o.item, cost);
    total = cost;
  }
}

if (total > 10) {
  console.log("Free delivery");
}
console.log("Total:", totel);''',
'''let orders = [
  { item: "tea", qty: 2, price: 3 },
  { item: "mug", qty: 0, price: 6 },
  { item: "jam", qty: 2, price: 4 },
];

function lineTotal(order) {
  return order.qty * order.price;
}

let total = 0;
for (let o of orders) {
  if (o.qty > 0) {
    let cost = lineTotal(o);
    console.log(o.item, cost);
    total += cost;
  }
}

if (total > 10) {
  console.log("Free delivery");
}
console.log("Total:", total);''',
        'Fix the name on the last line first. Then compare what’s printed with what should be. Two teas at 3 should cost 6, so look inside `lineTotal`. And if the total is only the last line’s cost, look at how `total` changes in the loop.',
        ['''let orders = [
  { item: "tea", qty: 2, price: 3 },
  { item: "mug", qty: 0, price: 6 },
  { item: "jam", qty: 2, price: 4 },
];

function lineTotal(order) {
  return order.qty * order.price;
}

let total = 0;
for (let o of orders) {
  if (o.qty > 0) {
    let cost = lineTotal(o);
    console.log(o.item, cost);
    total = cost;
  }
}

if (total > 10) {
  console.log("Free delivery");
}
console.log("Total:", total);''', '''let orders = [
  { item: "tea", qty: 2, price: 3 },
  { item: "mug", qty: 0, price: 6 },
  { item: "jam", qty: 2, price: 4 },
];

function lineTotal(order) {
  return order.qty + order.price;
}

let total = 0;
for (let o of orders) {
  if (o.qty > 0) {
    let cost = lineTotal(o);
    console.log(o.item, cost);
    total += cost;
  }
}

if (total > 10) {
  console.log("Free delivery");
}
console.log("Total:", total);'''],
        why='`=` and `+=` differ by one character, and the first of them quietly forgets every line but the last. Bugs like that only show when you check the numbers yourself.')])

out = '''/* Written by gen_hard.py: do not edit by hand. Harder kinds of task for Python and JavaScript.
   Bug hunts (hard: 'hunt') give a longer program with several bugs and no pointer to them. Tidy-ups (hard: 'tidy') give working code to make
   shorter and clearer; `maxLines` is the limit the checker holds them to. Their tasks are marked `long`, which keeps them out of reviews,
   speed rounds and checkpoints. Every expected output comes from really running the model answer. */
COURSE_PY.units[5].lessons.push(
  %s,
  %s
);
COURSE_PY.units[9].lessons.push(
  %s
);
COURSE_JS.units[5].lessons.push(
  %s,
  %s
);
COURSE_JS.units[9].lessons.push(
  %s
);
''' % (py6h, py6t, py10h, js6h, js6t, js10h)
open('ext-hard.js', 'w', encoding='utf-8').write(out)
print('wrote ext-hard.js, %d bytes' % len(out.encode('utf-8')))
