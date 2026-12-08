# Builds ext-projects.js: longer "Project" lessons where the learner builds a small app in six stages.
# Each stage's model answer is really run here (python3 / node) to work out what it should print, so the lessons can't drift from the code.
#   python3 gen_projects.py
import json, subprocess, re

def run(lang, code):
    cmd = ['python3', '-c', code] if lang == 'py' else ['node', '-e', code]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
    assert r.returncode == 0, (lang, r.stderr[-400:], code)
    return '\n'.join(l.rstrip() for l in r.stdout.rstrip('\n').split('\n'))

def swap(lang, code, name, val):
    pat = (r'^[ \t]*(?:let|const|var)[ \t]+' + name + r'[ \t]*=(?!=).*$') if lang == 'js' else ('^' + name + r'[ \t]*=(?!=).*$')
    out, n = re.subn(pat, ('let %s = %s;' % (name, val)) if lang == 'js' else ('%s = %s' % (name, val)), code, count=1, flags=re.M)
    assert n == 1, name
    return out

J = lambda s: json.dumps(s, ensure_ascii=False)

def lesson(lang, lid, title, blurb, intro_h, intro_md, base, stages, outro):
    steps = ["{ t: 'learn', h: %s, md: %s }" % (J(intro_h), J(intro_md))]
    prev = base
    for i, st in enumerate(stages):
        sol = st['sol'] if 'sol' in st else prev.rstrip('\n') + '\n' + st['add']
        sol = sol.rstrip('\n')
        want = run(lang, sol)
        assert run(lang, prev) != want or i == 0, 'stage %d changes nothing' % (i + 1)
        parts = ["t: 'code'"] + (['carry: true'] if i else []) + ['q: ' + J('Stage %d. %s' % (i + 1, st['q'])), 'starter: ' + J(prev.rstrip('\n') + '\n'), 'expect: ' + J(want)]
        if st.get('must'): parts.append('must: [' + ', '.join('[/%s/, %s]' % (m[0], J(m[1])) for m in st['must']) + ']')
        if st.get('vary'):
            name, vals = st['vary']
            parts.append('vary: { name: %s, cases: [%s] }' % (J(name), ', '.join('[%s, %s]' % (J(v), J(run(lang, swap(lang, sol, name, v)))) for v in vals)))
        parts += ['hint: ' + J(st['hint']), 'sol: ' + J(sol)]
        if i == len(stages) - 1: parts.append('why: ' + J(outro))
        steps.append('{ ' + ', '.join(parts) + ' }')
        prev = sol
        print('  %s stage %d prints %d lines' % (lid, i + 1, len(want.split('\n'))))
    return "{ id: %s, title: %s, blurb: %s, build: true, project: true,\n    steps: [\n      %s\n    ] }" % (J(lid), J(title), J(blurb), ',\n      '.join(steps))

PY_BASE = '''expenses = [
    {"item": "bus", "cost": 3, "kind": "travel"},
    {"item": "lunch", "cost": 6, "kind": "food"},
    {"item": "train", "cost": 12, "kind": "travel"},
    {"item": "coffee", "cost": 3, "kind": "food"},
]
budget = 20
'''
py = lesson('py', 'u8l4', 'Project: an expense tracker', 'Six stages, one useful program',
    'A program you could really use',
    'This project is bigger than a Build lesson. Over six stages you’ll write an expense tracker: a program that lists what you’ve spent, totals it, breaks it down by kind and checks it against a budget.\n\nEach expense is a dictionary, and they’re kept in a list. Nothing here is new. What’s new is the size: about forty lines that all work together, written by you. Your code carries over from each stage to the next, and when you finish, it’s saved to the Playground for you to keep building on.',
    PY_BASE, [
    { 'q': 'Loop over the expenses, and print each item with its cost.',
      'add': 'for e in expenses:\n    print(e["item"], e["cost"])',
      'must': [(r'\bfor\b', 'Use a `for` loop over the list.')],
      'hint': 'Each expense is a dictionary, so inside `for e in expenses:` you can print `e["item"]` and `e["cost"]`.' },
    { 'q': 'Write a function called total that takes a list of expenses and returns their costs added up. Then print Total: with the total of all the expenses.',
      'add': '\ndef total(items):\n    amount = 0\n    for e in items:\n        amount += e["cost"]\n    return amount\n\nprint("Total:", total(expenses))',
      'must': [(r'def\s+total\s*\(', 'Define the function with `def total(items):`.'), (r'\breturn\b', 'The function should `return` the total, so that it can be reused.')],
      'hint': 'Start a count at 0, add each `e["cost"]` in a loop, and `return` the count. Then `print("Total:", total(expenses))`.' },
    { 'q': 'Write a function called only that takes a kind, such as "food", and returns a list of just the expenses of that kind. Use it with total to print Travel: and Food: with their totals.',
      'add': '\ndef only(kind):\n    found = []\n    for e in expenses:\n        if e["kind"] == kind:\n            found.append(e)\n    return found\n\nprint("Travel:", total(only("travel")))\nprint("Food:", total(only("food")))',
      'must': [(r'def\s+only\s*\(', 'Define the function with `def only(kind):`.'), (r'total\s*\(\s*only\s*\(', 'Feed one function into the other: `total(only("travel"))`.')],
      'hint': 'Inside `only`, start with an empty list, and `append` each expense whose `e["kind"]` equals `kind`. Then `print("Travel:", total(only("travel")))`.' },
    { 'q': 'Build a dictionary called by_kind that holds the total for every kind, whatever kinds there are. Then print each kind with its total, one to a line.',
      'add': '\nby_kind = {}\nfor e in expenses:\n    kind = e["kind"]\n    if kind not in by_kind:\n        by_kind[kind] = 0\n    by_kind[kind] += e["cost"]\nfor kind in by_kind:\n    print(kind, by_kind[kind])',
      'must': [(r'by_kind\s*=\s*\{\s*\}', 'Start with an empty dictionary: `by_kind = {}`.')],
      'hint': 'For each expense, if its kind isn’t in `by_kind` yet, set it to 0. Then add the cost to `by_kind[kind]`. A second loop, `for kind in by_kind:`, prints the results.' },
    { 'q': 'Find the biggest single expense with a loop, and print Biggest: with its item and its cost.',
      'add': '\nbiggest = expenses[0]\nfor e in expenses:\n    if e["cost"] > biggest["cost"]:\n        biggest = e\nprint("Biggest:", biggest["item"], biggest["cost"])',
      'must': [(r'\bbiggest\b', 'Keep the biggest expense so far in a variable called `biggest`.')],
      'hint': 'Start with `biggest = expenses[0]`. In a loop, replace it whenever `e["cost"]` is more than `biggest["cost"]`.' },
    { 'q': 'Last, the budget. If the total is more than the budget, print Over budget by and the difference. Otherwise print how much is left, followed by the word left.',
      'add': '\nspent = total(expenses)\nif spent > budget:\n    print("Over budget by", spent - budget)\nelse:\n    print(budget - spent, "left")',
      'vary': ('budget', ['30', '24']),
      'hint': 'Work out `spent = total(expenses)`. Then `if spent > budget:` prints `"Over budget by", spent - budget`, and the `else` prints `budget - spent, "left"`.' },
    ],
    'That’s a real program: data, three functions, a summary and a decision. It’s now in the Playground under Projects. Try adding an expense of your own, or a function that lists everything over £5.')

JS_BASE = '''let tasks = [
  { title: "Buy milk", mins: 10, done: true },
  { title: "Fix bike", mins: 45, done: false },
  { title: "Call Jo", mins: 15, done: false },
];
'''
S1 = JS_BASE + '''
for (let task of tasks) {
  console.log(task.title);
}'''
SHOW = '''
function show(task) {
  if (task.done) {
    return "[x] " + task.title;
  }
  return "[ ] " + task.title;
}
'''
LOOP = '''
for (let task of tasks) {
  console.log(show(task));
}'''
LEFT = '''
let left = 0;
for (let task of tasks) {
  if (!task.done) {
    left++;
  }
}
console.log(left + " left");'''
FINISH = '''
function finish(title) {
  for (let task of tasks) {
    if (task.title === title) {
      task.done = true;
    }
  }
}
'''
ADD = '''
function add(title, mins) {
  tasks.push({ title: title, mins: mins, done: false });
}
'''
TIME = '''
let time = 0;
for (let task of tasks) {
  if (!task.done) {
    time += task.mins;
  }
}
console.log("Time left: " + time + " minutes");'''
js = lesson('js', 'j8l4', 'Project: a to-do list', 'Six stages, one small app',
    'The app everyone builds first',
    'This project is bigger than a Build lesson. Over six stages you’ll write the working parts of a to-do list app: showing tasks, ticking them off, adding new ones and adding up the time left.\n\nEach task is an object, and they’re kept in an array. Nothing here is new. What’s new is the size: about forty lines that all work together, written by you. Your code carries over from each stage to the next, and when you finish, it’s saved to the Playground for you to keep building on.',
    JS_BASE, [
    { 'q': 'Loop over the tasks, and print the title of each one.',
      'sol': S1,
      'must': [(r'\bfor\b', 'Use a `for...of` loop over the array.')],
      'hint': 'Inside `for (let task of tasks) { }`, print `task.title`.' },
    { 'q': 'Write a function called show that takes a task and returns a line for it: [x] and the title when it’s done, or [ ] and the title when it isn’t. Print that line in the loop, in place of the bare title.',
      'sol': JS_BASE + SHOW + LOOP,
      'must': [(r'function\s+show\s*\(', 'Define the function with `function show(task) { }`.'), (r'\breturn\b', 'The function should `return` the line, and the loop should print it.')],
      'hint': 'Inside `show`, `if (task.done)` returns `"[x] " + task.title`. Otherwise return `"[ ] " + task.title`. The loop then prints `show(task)`.' },
    { 'q': 'After the list, count the tasks that aren’t done, and print the count followed by the word left.',
      'sol': JS_BASE + SHOW + LOOP + '\n' + LEFT,
      'must': [(r'!\s*task\.done|task\.done\s*===?\s*false', 'Test each task with `!task.done`, which is true when it isn’t done.')],
      'hint': 'Start `let left = 0;`. In a second loop, add one whenever `!task.done`. Then print `left + " left"`.' },
    { 'q': 'Write a function called finish that takes a title and marks the task with that title as done. Call it for "Call Jo", above the loop that shows the list.',
      'sol': JS_BASE + SHOW + FINISH + '\nfinish("Call Jo");\n' + LOOP + '\n' + LEFT,
      'must': [(r'function\s+finish\s*\(', 'Define the function with `function finish(title) { }`.'), (r'finish\s*\(\s*["\']Call Jo["\']\s*\)', 'Call it with `finish("Call Jo");` before the list is shown.')],
      'hint': 'Inside `finish`, loop over the tasks, and when `task.title === title`, set `task.done = true`. Put `finish("Call Jo");` above the loop that prints the list.' },
    { 'q': 'Write a function called add that takes a title and a number of minutes, and pushes a new, unfinished task onto the array. Use it to add "Water plants", 5 minutes, above the loop that shows the list.',
      'sol': JS_BASE + SHOW + FINISH + ADD + '\nfinish("Call Jo");\nadd("Water plants", 5);\n' + LOOP + '\n' + LEFT,
      'must': [(r'function\s+add\s*\(', 'Define the function with `function add(title, mins) { }`.'), (r'\.push\s*\(', 'Use `tasks.push( )` to put the new task on the end of the array.')],
      'hint': 'Inside `add`, call `tasks.push({ title: title, mins: mins, done: false });`. Then `add("Water plants", 5);` goes next to the call to `finish`.' },
    { 'q': 'Last, add up the minutes of the tasks still to do, and print Time left: with the number, followed by the word minutes.',
      'sol': JS_BASE + SHOW + FINISH + ADD + '\nfinish("Call Jo");\nadd("Water plants", 5);\n' + LOOP + '\n' + LEFT + '\n' + TIME,
      'hint': 'Start `let time = 0;`. Loop over the tasks, and add `task.mins` whenever `!task.done`. Then print `"Time left: " + time + " minutes"`.' },
    ],
    'That’s the heart of every to-do app there is: data, functions that change it, and a display that follows the data. It’s now in the Playground under Projects. Try a function that removes a task, or show the minutes beside each title.')

open('ext-projects.js', 'w', encoding='utf8').write('''/* Written by gen_projects.py: do not edit by hand. Longer "Project" lessons, added to the end of a unit.
   The expected output of every stage comes from really running its model answer. */
COURSE_PY.units[7].lessons.push(
  %s
);
COURSE_JS.units[7].lessons.push(
  %s
);
''' % (py, js))
print('wrote ext-projects.js')
