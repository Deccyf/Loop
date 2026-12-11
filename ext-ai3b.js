/* AI from scratch, Level 3, second half (units a11 and a12): perplexity, held-out data and smoothing, evals, top-k and top-p sampling,
   the context budget, and a build that finds the right notes to put in a prompt.
   The first half is in ext-ai3.js, and the rules are the same. The names and their tables are Level 2's (AI2_NAMES and the rest, in ext-ai2.js).
   A Python string that needs a line break is written "\\n" here, because the code sits inside a JavaScript template. */
var AI3_PERP = `def perplexity(chances):
    total = 0
    for c in chances:
        total += -math.log(c)
    return math.exp(total / len(chances))
`;
/* a11l2: a table built from some of the names only */
var AI3_SPLIT = `train = ["mina", "nami", "anna",
         "mani", "nina", "amin"]
held = ["iman", "aman"]
`;
var AI3_BUILD = `def build(names):
    three = {}
    for name in names:
        text = ".." + name + "."
        for i in range(2, len(text)):
            ctx = text[i - 2:i]
            nxt = text[i]
            if ctx not in three:
                three[ctx] = {}
            row = three[ctx]
            row[nxt] = row.get(nxt, 0) + 1
    return three
`;
var AI3_SMOOTH = (body) => `vocab = [".", "a", "i", "m", "n"]

def smooth(row, symbol, k):
` + body;
var AI3_SMOOTH_BODY = `    total = sum(row.values()) + k * len(vocab)
    return (row.get(symbol, 0) + k) / total
`;
/* a11l3: a stand-in for a model, and questions with known answers */
var AI3_MODEL = `answers = {
    "2 + 2": "4",
    "10 - 3": "7.",
    "6 * 7": "The answer is 42",
    "9 / 3": "3.0",
    "capital of france": "Paris",
    "capital of spain": "Barcelona",
}

def model(question):
    return answers[question]
`;
var AI3_TESTS = `tests = [
    ("2 + 2", "4"), ("10 - 3", "7"),
    ("6 * 7", "42"), ("9 / 3", "3"),
    ("capital of france", "paris"),
    ("capital of spain", "madrid"),
]
`;
var AI3_TIDY = `def tidy(text):
    return text.strip().lower().rstrip(".")
`;
var AI3_KINDS = `tests = [
    ("sums", "2 + 2", "4"),
    ("sums", "10 - 3", "7"),
    ("sums", "6 * 7", "42"),
    ("sums", "9 / 3", "3"),
    ("places", "capital of france", "paris"),
    ("places", "capital of spain", "madrid"),
]
`;
var AI3_TALLY = (mark) => `tally = {}
for kind, question, want in tests:
    if kind not in tally:
        tally[kind] = [0, 0]
    tally[kind][1] += 1
    if ` + mark + `:
        tally[kind][0] += 1

for kind in tally:
    right, asked = tally[kind]
    print(kind, right, "of", asked)`;
/* a12l1: what comes after "I'd like a cup of" */
var AI3_CUP = `chances = {
    "tea": 0.5, "coffee": 0.25,
    "juice": 0.125, "mud": 0.0625,
    "gravel": 0.0625,
}
`;
var AI3_RANKED = `def ranked(chances):
    return sorted(chances, key=chances.get,
                  reverse=True)
`;
var AI3_TOPK = (body) => `def top_k(chances, k):
    out = {}
` + body + `    return out
`;
var AI3_TOPK_BODY = `    keep = ranked(chances)[:k]
    total = 0
    for w in keep:
        total += chances[w]
    for w in keep:
        out[w] = round(chances[w] / total, 2)
`;
var AI3_TOPP = (body) => `def top_p(chances, p):
    keep = []
    total = 0
` + body + `    return keep
`;
var AI3_TOPP_BODY = `    for w in ranked(chances):
        keep.append(w)
        total += chances[w]
        if total >= p:
            break
`;
/* a12l2: a conversation, and a budget of words */
var AI3_SIZE = `def size(text):
    return len(text.split())
`;
var AI3_RULES = `rules = ("You are a guide to the library. "
         "Answer in one short sentence.")
`;
var AI3_TALK = `chat = [
    "Hello, when do you open?",
    "We open at nine on weekdays.",
    "Can I bring my dog?",
    "Only guide dogs are allowed inside.",
    "How many books can I borrow?",
    "Six at a time.",
    "And how long can I keep them?",
]
`;
var AI3_FIT = (body) => `def fit(messages, budget):
    kept = []
    used = 0
` + body + `    return kept
`;
var AI3_FIT_BODY = `    for m in reversed(messages):
        if used + size(m) > budget:
            break
        kept.insert(0, m)
        used += size(m)
`;
/* a12l3: answer from notes, stage by stage */
var AI3_N_HEAD = `notes = [
    "The library opens at nine on weekdays.",
    "Late books cost ten pence a day.",
    "The reading group meets on Tuesdays.",
    "Members can borrow six books at a time.",
    "The library is closed on bank holidays.",
    "Guide dogs are welcome in every room.",
]
rules = "Answer from these notes only."
ask = "How many books can members borrow?"

def words_of(text):
    text = text.lower()
    for mark in ".,?!":
        text = text.replace(mark, "")
    return set(text.split())
`;
var AI3_N1 = AI3_N_HEAD + `
def score(question, note):
    a = words_of(question)
    b = words_of(note)
    return len(a & b)

for note in notes:
    print(score(ask, note), note)
`;
var AI3_N2 = AI3_N1 + `
def best(question, n):
    pairs = []
    for note in notes:
        s = score(question, note)
        pairs.append([s, note])
    pairs.sort(reverse=True)
    return [pair[1] for pair in pairs[:n]]

for note in best(ask, 2):
    print(note)
`;
var AI3_N3 = AI3_N2 + `
def build(question):
    text = rules + "\\n\\n"
    for note in best(question, 2):
        text += "- " + note + "\\n"
    text += "\\nQuestion: " + question + "\\n"
    text += "Answer:"
    return text

print(build(ask))
`;

COURSE_AI.units.push(
  {
    id: 'a11', title: 'Training and measuring',
    lessons: [
      {
        id: 'a11l1', title: 'Perplexity', blurb: 'One number for how unsure a model is',
        steps: [
          { t: 'learn', h: 'A loss you can picture',
            md: 'The loss so far has been an average of logs, which is hard to picture. Raise `e` to that average, with `math.exp`, and you get the perplexity. It reads as a number of choices.\n\nA model that spreads its bets evenly over 5 symbols has a perplexity of 5: it’s as unsure as a five-sided dice. One that gives every real next token a chance of a half scores 2. One that’s certain and right every time scores 1, and nothing can score lower.',
            code: `import math

` + AI3_PERP + `
print(round(perplexity([0.2] * 5), 2))
print(round(perplexity([0.5, 0.5, 0.5]), 2))
print(round(perplexity([1.0, 1.0]), 2))` },
          { t: 'learn', h: 'The names models, measured',
            md: 'Here are Level 2’s two tables again, measured this way. Looking one letter back, the model is about as unsure as a choice among three. Looking two letters back, it’s down to about two.\n\nPerplexity is how language models are compared on the same text. Lower is better, and it only means something when the tokens and the text are the same for both.',
            code: `import math
` + AI2_NAMES + `
` + AI2_TWO + `
` + AI2_THREE + `
` + AI2_SHARE + `
` + AI3_PERP + `
def chances_for(table, size):
    out = []
    for name in names:
        text = ".." + name + "."
        for i in range(2, len(text)):
            row = table[text[i - size:i]]
            out.append(share(row, text[i]))
    return out

p = perplexity(chances_for(two, 1))
print(round(p, 2))
p = perplexity(chances_for(three, 2))
print(round(p, 2))` },
          { t: 'choice', q: 'A model has a perplexity of exactly 1 on some text. What does that mean?',
            opts: ['It gave every real next token a chance of 1: sure, and always right', 'It got exactly one token right in the whole text', 'It was as unsure as a coin toss about every token', 'It gave every possible token the same chance'], a: 0,
            why: 'One choice is no choice. It only happens when a model has memorised the text, which is a warning as much as a result.' },
          { t: 'learn', h: 'Confident and wrong costs most',
            md: 'These two models each make four guesses. The first is nearly certain every time, and badly wrong once. The second hedges, and is never badly wrong.\n\nThe hedger wins easily. A loss built on logs charges heavily for a confident mistake, which is why a well-trained model’s chances are worth reading: it has been taught not to say “certainly” unless it is.',
            code: `import math

` + AI3_PERP + `
bold = [0.99, 0.99, 0.99, 0.001]
careful = [0.6, 0.6, 0.6, 0.6]
print(round(perplexity(bold), 2))
print(round(perplexity(careful), 2))` },
          { t: 'choice', q: 'Model A gives each real next token a chance of 0.5. Model B gives each one 0.25. What are their perplexities?',
            opts: ['2 for A, and 4 for B', '0.5 for A, and 0.25 for B', '4 for A, and 2 for B', '50 for A, and 25 for B'], a: 0,
            why: 'A chance of one in two, every time, is a perplexity of 2. One in four is 4. Halving the chances doubles the number of choices.' },
          { t: 'code', q: 'Write the body of `perplexity`. Add up minus the log of each chance, divide by how many there are, and return `e` to that power, with `math.exp`.',
            starter: `import math

def perplexity(chances):
    return 0

chances = [0.5, 0.25]
print(round(perplexity(chances), 2))`,
            expect: '2.83',
            vary: { name: 'chances', cases: [['[0.25, 0.25, 0.25, 0.25]', '4.0'], ['[0.9, 0.9, 0.1]', '2.31']] },
            nudge: 'It’s the average loss from Level 1, with one more step at the end.',
            hint: '`total = 0`, then `for c in chances: total += -math.log(c)`, and `return math.exp(total / len(chances))`.',
            sol: `import math

` + AI3_PERP + `
chances = [0.5, 0.25]
print(round(perplexity(chances), 2))` },
          { t: 'code', q: 'Write the body of `name_chances`, which lists the chance the two-letters-back table gave to each real next symbol of a name, the final dot included. `share` and `perplexity` are written for you.',
            starter: `import math
` + AI2_NAMES + `
` + AI2_THREE + `
` + AI2_SHARE + `
` + AI3_PERP + `
def name_chances(name):
    text = ".." + name + "."
    out = []

    return out

tries = ["nina", "mina"]
for name in tries:
    p = perplexity(name_chances(name))
    print(name, round(p, 2))`,
            expect: 'nina 2.0\nmina 1.89',
            vary: { name: 'tries', cases: [['["anna"]', 'anna 2.12'], ['["nami", "amin"]', 'nami 2.7\namin 1.93']] },
            nudge: 'One chance for each position from 2 onwards: the row for the two symbols before it, and the share of the symbol that’s really there.',
            hint: '`for i in range(2, len(text)):` with `row = three[text[i - 2:i]]` and `out.append(share(row, text[i]))`.',
            sol: `import math
` + AI2_NAMES + `
` + AI2_THREE + `
` + AI2_SHARE + `
` + AI3_PERP + `
def name_chances(name):
    text = ".." + name + "."
    out = []
    for i in range(2, len(text)):
        row = three[text[i - 2:i]]
        out.append(share(row, text[i]))
    return out

tries = ["nina", "mina"]
for name in tries:
    p = perplexity(name_chances(name))
    print(name, round(p, 2))` }
        ]
      },
      {
        id: 'a11l2', title: 'Held-out data', blurb: 'Why a model is tested on text it never saw',
        steps: [
          { t: 'learn', h: 'It has seen the answers',
            md: 'Every score so far was measured on the names the table was built from. That’s a model marking its own homework.\n\nThis time the table is built from six of the names, and two are held back. The names it learned from get sensible chances. The two it never saw get none at all, though they’re exactly the same kind of name. The table hasn’t learned what names are like. It has memorised six of them.',
            code: AI3_SPLIT + `
` + AI3_BUILD + `
` + AI2_SHARE + `
three = build(train)

def chance(name):
    text = ".." + name + "."
    p = 1
    for i in range(2, len(text)):
        row = three.get(text[i - 2:i], {})
        if not row:
            return 0.0
        p *= share(row, text[i])
    return p

for name in train[:2] + held:
    print(name, round(chance(name), 3))` },
          { t: 'learn', h: 'Never say never',
            md: 'A chance of nought is a claim that something can’t happen. The cure is smoothing: add a small number, `k`, to every count before working out the shares. Nothing is impossible any more.\n\nEach line here is `k`, then the loss on the training names, then the loss on the held-out ones. More smoothing costs a little on the names the table knows, and helps a great deal on the ones it doesn’t.',
            code: `import math
` + AI3_SPLIT + `
` + AI3_BUILD + `
three = build(train)
` + AI3_SMOOTH(AI3_SMOOTH_BODY) + `
def average_loss(names, k):
    total = 0
    count = 0
    for name in names:
        text = ".." + name + "."
        for i in range(2, len(text)):
            row = three.get(text[i - 2:i], {})
            p = smooth(row, text[i], k)
            total += -math.log(p)
            count += 1
    return round(total / count, 2)

for k in [0.01, 1]:
    a = average_loss(train, k)
    b = average_loss(held, k)
    print(k, a, b)` },
          { t: 'choice', q: 'Why is some text held back when a model is trained?',
            opts: ['To measure how it does on unseen text, the only kind it meets in use', 'To make training faster, with less text to read', 'Because a model can’t store all of its training text', 'So that the loss starts lower on the first lap'], a: 0,
            why: 'A score on the training text rewards memory. A score on held-out text rewards having learned the pattern.' },
          { t: 'learn', h: 'Too good to be true',
            md: 'These are the losses from six laps of an imaginary training run: one on the training text, and one on text held back for checking, called the validation set.\n\nThe training loss keeps falling, because a big enough model can go on memorising. The validation loss turns round after lap 4. From there on the model is learning its training text by heart, not the pattern behind it. That’s overfitting, and stopping at the turn is called early stopping.',
            code: `train = [1.9, 1.5, 1.2, 1.0, 0.8, 0.7]
valid = [2.0, 1.7, 1.5, 1.4, 1.5, 1.7]

for lap in range(len(valid)):
    print(lap + 1, train[lap], valid[lap])
print("lowest:", min(valid))` },
          { t: 'choice', q: 'Lap after lap, the training loss falls and the validation loss rises. What’s happening?',
            opts: ['The model is overfitting: memorising its training text', 'The rate is too high, so it’s jumping about', 'The model needs more laps to settle down', 'The validation text is too easy for it'], a: 0,
            why: 'The two losses moving apart is the sign. The weights to keep are the ones from the lap where the validation loss was lowest.' },
          { t: 'code', q: 'Write the body of `smooth`: the symbol’s count plus `k`, over the row’s total plus `k` for every symbol in `vocab`.',
            starter: AI3_SMOOTH(`    return 0
`) + `
row = {"a": 4, "n": 1}
for symbol in ["a", "n", "m"]:
    print(symbol, smooth(row, symbol, 1))`,
            expect: 'a 0.5\nn 0.2\nm 0.1',
            vary: { name: 'row', cases: [['{"n": 3}', 'a 0.125\nn 0.5\nm 0.125'], ['{}', 'a 0.2\nn 0.2\nm 0.2']] },
            nudge: 'A symbol that isn’t in the row has a count of nought, which `row.get(symbol, 0)` gives you.',
            hint: '`total = sum(row.values()) + k * len(vocab)` then `return (row.get(symbol, 0) + k) / total`.',
            sol: AI3_SMOOTH(AI3_SMOOTH_BODY) + `
row = {"a": 4, "n": 1}
for symbol in ["a", "n", "m"]:
    print(symbol, smooth(row, symbol, 1))`,
            why: 'Even an empty row now gives every symbol an equal share. A model should be unsure about what it has never seen, not certain that it’s impossible.' },
          { t: 'code', q: 'Write `best_lap(valid)`, which returns the number of the lap with the lowest validation loss. Laps are counted from 1.',
            starter: `def best_lap(valid):
    return 0

valid = [2.0, 1.7, 1.5, 1.4, 1.5, 1.7]
print(best_lap(valid))`,
            expect: '4',
            vary: { name: 'valid', cases: [['[3.0, 2.0, 2.5]', '2'], ['[1.0, 0.9, 0.8]', '3'], ['[0.5, 0.6]', '1']] },
            nudge: 'Find the place of the smallest number, then add 1, because places count from nought.',
            hint: '`best = 0`, then `for i in range(len(valid)):` with `if valid[i] < valid[best]: best = i`, and `return best + 1`.',
            sol: `def best_lap(valid):
    best = 0
    for i in range(len(valid)):
        if valid[i] < valid[best]:
            best = i
    return best + 1

valid = [2.0, 1.7, 1.5, 1.4, 1.5, 1.7]
print(best_lap(valid))` }
        ]
      },
      {
        id: 'a11l3', title: 'Evals', blurb: 'Testing what a model does, not only its loss',
        steps: [
          { t: 'learn', h: 'Questions with known answers',
            md: 'Loss measures next-token guessing. What people want to know is whether the answers are any good. An eval is a set of questions with known answers, a way of marking, and a score.\n\nHere a small table stands in for the model, so that the marking is what you look at. Marked by exact match, it gets 1 out of 6.',
            code: AI3_MODEL + `
` + AI3_TESTS + `
right = 0
for question, want in tests:
    if model(question) == want:
        right += 1
print(right, "of", len(tests))` },
          { t: 'learn', h: 'Marking is the hard part',
            md: 'Look at what it said. `7.` and `Paris` are right answers in the wrong shape. Tidy each answer first, and the score is 3. Accept any answer that has the wanted one inside it, and the score is 5.\n\nSame model, same questions, and scores of 1, 3 and 5. The looser marking is fairer to `The answer is 42`, and it’s also easy to fool, as the last line shows.',
            code: AI3_MODEL + `
` + AI3_TESTS + `
` + AI3_TIDY + `
exact = 0
inside = 0
for question, want in tests:
    got = tidy(model(question))
    if got == want:
        exact += 1
    if want in got:
        inside += 1
print(exact, inside)
print("4" in "42")` },
          { t: 'choice', q: 'A marker counts an answer as right when the wanted answer appears anywhere inside it. The wanted answer is `4`, and the model says `42`. What happens?',
            opts: ['It’s marked right, wrongly', 'It’s marked wrong, correctly', 'The marker stops with an error', 'It’s marked half right'], a: 0,
            why: 'Every way of marking has holes like this. Before trusting a score, read some of the answers it counted as right, and some it counted as wrong.' },
          { t: 'learn', h: 'One score hides a lot',
            md: 'Five out of six sounds fine. Split by kind, it’s all of the sums, and half of the places. A single figure can hide a whole subject the model is poor at.\n\nThere’s a second trap. If an eval’s questions are published, they can end up in a later model’s training text, and then the score measures memory. That’s the held-out rule again: test on what it hasn’t seen.',
            code: AI3_MODEL + `
` + AI3_TIDY + `
` + AI3_KINDS + `
` + AI3_TALLY('want in tidy(model(question))') },
          { t: 'choice', q: 'A model scores 95 per cent on a well-known public test, and far lower on new questions of the same kind. What’s the likeliest reason?',
            opts: ['The public test’s questions were in its training text', 'The new questions were marked more kindly', 'Its temperature was too low', 'Its context window was too short'], a: 0,
            why: 'A test a model has seen measures what it remembers. It’s why careful evals keep some questions private, and write new ones.' },
          { t: 'code', q: 'Write the body of `accuracy`. Count the tests where the model’s answer, tidied, is exactly the wanted answer, and return the share that were right.',
            starter: AI3_MODEL + `
` + AI3_TESTS + `
` + AI3_TIDY + `
def accuracy(tests):
    return 0

n = 6
print(accuracy(tests[:n]))`,
            expect: '0.5',
            vary: { name: 'n', cases: [['2', '1.0'], ['5', '0.6']] },
            nudge: 'Each test is a pair: a question and the wanted answer.',
            hint: '`right = 0`, then `for question, want in tests:` with `if tidy(model(question)) == want: right += 1`, and `return right / len(tests)`.',
            sol: AI3_MODEL + `
` + AI3_TESTS + `
` + AI3_TIDY + `
def accuracy(tests):
    right = 0
    for question, want in tests:
        if tidy(model(question)) == want:
            right += 1
    return right / len(tests)

n = 6
print(accuracy(tests[:n]))` },
          { t: 'code', q: 'Split the score by kind. Each kind has a pair of counts in `tally`: right so far, and asked so far. For each test, add 1 to the second count of its kind, and add 1 to the first if the tidied answer is exactly right.',
            starter: AI3_MODEL + `
` + AI3_TIDY + `
` + AI3_KINDS + `
tally = {}
for kind, question, want in tests:
    if kind not in tally:
        tally[kind] = [0, 0]

for kind in tally:
    right, asked = tally[kind]
    print(kind, right, "of", asked)`,
            expect: 'sums 2 of 4\nplaces 1 of 2',
            must: [[/tally\s*\[\s*kind\s*\]\s*\[\s*1\s*\]\s*\+=\s*1|tally\s*\[\s*kind\s*\]\s*\[\s*1\s*\]\s*=/, 'Count every test of each kind: `tally[kind][1] += 1`.'], [/tidy\s*\(\s*model\s*\(/, 'Mark each answer with `tidy(model(question)) == want`.']],
            nudge: 'Two more steps inside the loop, after the pair has been made: count the test, then mark it.',
            hint: 'Inside the loop, after the `if`: `tally[kind][1] += 1`, then `if tidy(model(question)) == want: tally[kind][0] += 1`.',
            sol: AI3_MODEL + `
` + AI3_TIDY + `
` + AI3_KINDS + `
` + AI3_TALLY('tidy(model(question)) == want'),
            why: 'Marked strictly, the sums drop to 2 of 4. How you mark changes the story as much as the model does, so a score should always come with its marking rule.' }
        ]
      }
    ]
  },
  {
    id: 'a12', title: 'Using a model well',
    lessons: [
      {
        id: 'a12l1', title: 'Top-k and top-p', blurb: 'Cutting off the unlikely tail before picking',
        steps: [
          { t: 'learn', h: 'The trouble with the tail',
            md: 'These are a model’s chances for the word after “I’d like a cup of”. Pick by chance, as Level 1 did, and one cup in eight is mud or gravel.\n\nIn a real model the tail isn’t two words. It’s tens of thousands of tokens or more, each very unlikely, that add up to a real share of the picks. Turning the temperature down helps, and it also squashes the good choices together. It’s better to cut the tail off first.',
            code: AI3_CUP + `
tail = chances["mud"] + chances["gravel"]
print(tail)
print(1 / tail)` },
          { t: 'learn', h: 'Top-k: keep the best few',
            md: 'Top-k keeps the `k` likeliest tokens, and throws the rest away. The chances that are left no longer add up to 1, so each is divided by their total.\n\n`ranked` sorts the words by their chance, biggest first. With a `k` of 2, mud is off the menu.',
            code: AI3_CUP + `
` + AI3_RANKED + `
` + AI3_TOPK(AI3_TOPK_BODY) + `
print(top_k(chances, 2))
print(top_k(chances, 3))` },
          { t: 'choice', q: 'What does a model write with a top-k of 1?',
            opts: ['The single likeliest token every time, so the same text on every run', 'One word, and then it stops', 'Text chosen evenly from the whole vocabulary', 'Nothing, because the chances no longer add up'], a: 0,
            why: 'With one token kept, there’s nothing left to choose between. It’s called greedy decoding, and it tends to be safe and repetitive.' },
          { t: 'learn', h: 'Top-p: keep enough to be sure',
            md: 'A fixed `k` is the same whether the model is sure or not. After “The capital of France is”, one token deserves nearly all the weight. After “My favourite colour is”, a dozen are reasonable.\n\nTop-p keeps the smallest set of top tokens whose chances add up to at least `p`. When the model is sure, that’s one token. When it isn’t, it’s several.',
            code: AI3_RANKED + `
` + AI3_TOPP(AI3_TOPP_BODY) + `
sure = {"paris": 0.9, "lyon": 0.05,
        "nice": 0.03, "rome": 0.02}
unsure = {"red": 0.3, "blue": 0.25,
          "green": 0.2, "pink": 0.15,
          "grey": 0.1}
print(top_p(sure, 0.7))
print(top_p(unsure, 0.7))` },
          { t: 'choice', q: 'Which setting keeps more tokens when the model is unsure, and fewer when it’s confident?',
            opts: ['Top-p', 'Top-k', 'The context window', 'The vocabulary size'], a: 0,
            why: 'Top-k always keeps the same number. Top-p keeps however many it takes to reach the share you asked for.' },
          { t: 'code', q: 'Write the body of `top_k`. Keep the first `k` words that `ranked` returns, add up their chances, and give each kept word its chance divided by that total, rounded to 2 places.',
            starter: AI3_CUP + `
` + AI3_RANKED + `
` + AI3_TOPK(`
`) + `
k = 2
print(top_k(chances, k))`,
            expect: "{'tea': 0.67, 'coffee': 0.33}",
            vary: { name: 'k', cases: [['3', "{'tea': 0.57, 'coffee': 0.29, 'juice': 0.14}"], ['1', "{'tea': 1.0}"]] },
            nudge: 'Two loops over the kept words: one to find the total, and one to share it out.',
            hint: '`keep = ranked(chances)[:k]`, then `total = 0` and `for w in keep: total += chances[w]`, then `for w in keep: out[w] = round(chances[w] / total, 2)`.',
            sol: AI3_CUP + `
` + AI3_RANKED + `
` + AI3_TOPK(AI3_TOPK_BODY) + `
k = 2
print(top_k(chances, k))` },
          { t: 'code', q: 'Write the body of `top_p`. Go through the words from the likeliest down, keeping each one and adding its chance to `total`. Stop as soon as the total reaches `p`.',
            starter: AI3_CUP + `
` + AI3_RANKED + `
` + AI3_TOPP(`
`) + `
p = 0.8
print(top_p(chances, p))`,
            expect: "['tea', 'coffee', 'juice']",
            vary: { name: 'p', cases: [['0.5', "['tea']"], ['0.9', "['tea', 'coffee', 'juice', 'mud']"]] },
            nudge: 'Keep the word first, then check the total. The word that takes the total past `p` is kept too.',
            hint: '`for w in ranked(chances):` with `keep.append(w)`, `total += chances[w]` and `if total >= p: break`.',
            sol: AI3_CUP + `
` + AI3_RANKED + `
` + AI3_TOPP(AI3_TOPP_BODY) + `
p = 0.8
print(top_p(chances, p))`,
            why: 'Temperature, top-k and top-p are the dials most tools offer. None of them changes what the model knows. They only change how it picks from the chances it already has.' }
        ]
      },
      {
        id: 'a12l2', title: 'The context budget', blurb: 'What goes into a prompt, and what to drop when it won’t fit',
        steps: [
          { t: 'learn', h: 'It starts from nothing each time',
            md: 'A model doesn’t remember your last message. Each time you send one, the app sends everything again: its own rules, the conversation so far, and your new line. All of it has to fit in the context window, with room left for the reply.\n\nThis counts words as a stand-in for tokens. In English a token is about three quarters of a word, so real counts run about a third higher.',
            code: AI3_SIZE + `
` + AI3_RULES + AI3_TALK + `
total = size(rules)
for message in chat:
    total += size(message)
print(size(rules), total)` },
          { t: 'learn', h: 'What to drop',
            md: 'When it won’t all fit, something has to go. The usual order: the rules always stay, then the newest messages, working backwards until the budget is spent.\n\nWith 20 words for the chat, only the last three messages fit. The dog has gone. Ask about it now, and the model has no idea it was ever mentioned.',
            code: AI3_SIZE + `
` + AI3_TALK + `
` + AI3_FIT(AI3_FIT_BODY) + `
for m in fit(chat, 20):
    print(m)` },
          { t: 'choice', q: 'A conversation has outgrown the window. What does an app usually keep?',
            opts: ['Its rules, and the most recent messages', 'The oldest messages, because they came first', 'Every other message', 'Only the longest messages'], a: 0,
            why: 'The rules say how to behave, and the latest messages say what’s being asked. Older ones are dropped, or squeezed into a summary.' },
          { t: 'learn', h: 'Say what you want',
            md: 'A model continues the text it’s given, so the prompt is all it has to go on. A good one puts the rules first, then the material, then the question, and ends where the answer should begin.\n\nThe same goes for what you type yourself. Say who it’s for, how long it should be, and what shape you want. A vague request gets the average of every answer it might have meant.',
            code: AI3_SIZE + `
` + AI3_RULES + AI3_TALK + `
` + AI3_FIT(AI3_FIT_BODY) + `
prompt = rules + "\\n\\n"
for m in fit(chat, 20):
    prompt += m + "\\n"
prompt += "\\nAnswer:"
print(prompt)` },
          { t: 'choice', q: 'Which request is likeliest to get a useful answer?',
            opts: ['Summarise this email in two sentences for a new reader', 'Summarise this, please, and make it good', 'Can you help me with this email?', 'Do the usual with this, like last time'], a: 0,
            why: 'It says what to do, how long to make it, and who it’s for. The others leave the model to guess all three.' },
          { t: 'code', q: 'Write the body of `fit`. Go through the messages from the newest back. Stop when the next one would take the words used over `budget`. Put each one you keep at the front of `kept`, so that they stay in order.',
            starter: AI3_SIZE + `
` + AI3_TALK + `
` + AI3_FIT(`
`) + `
budget = 20
for m in fit(chat, budget):
    print(m)`,
            expect: 'How many books can I borrow?\nSix at a time.\nAnd how long can I keep them?',
            vary: { name: 'budget', cases: [['10', 'And how long can I keep them?'], ['30', 'Can I bring my dog?\nOnly guide dogs are allowed inside.\nHow many books can I borrow?\nSix at a time.\nAnd how long can I keep them?']] },
            nudge: '`reversed(messages)` goes from the newest back. `kept.insert(0, m)` puts a message at the front.',
            hint: '`for m in reversed(messages):` with `if used + size(m) > budget: break`, then `kept.insert(0, m)` and `used += size(m)`.',
            sol: AI3_SIZE + `
` + AI3_TALK + `
` + AI3_FIT(AI3_FIT_BODY) + `
budget = 20
for m in fit(chat, budget):
    print(m)` },
          { t: 'code', q: 'Leave room for the reply. The window holds `window` words. Take away the size of the rules, and 10 more for the answer. Put what’s left in `room`, then print it, and how many messages of the chat fit in it.',
            starter: AI3_SIZE + `
` + AI3_RULES + AI3_TALK + `
` + AI3_FIT(AI3_FIT_BODY) + `
window = 40
room = 0
`,
            expect: '18\n3',
            vary: { name: 'window', cases: [['50', '28\n5'], ['30', '8\n1']] },
            must: [[/fit\s*\(\s*chat\s*,\s*room\s*\)/, 'Use `fit(chat, room)` to find the messages that fit.']],
            nudge: 'The rules and the reply are paid for first. The chat gets what’s left.',
            hint: '`room = window - size(rules) - 10`, then `print(room)` and `print(len(fit(chat, room)))`.',
            sol: AI3_SIZE + `
` + AI3_RULES + AI3_TALK + `
` + AI3_FIT(AI3_FIT_BODY) + `
window = 40
room = window - size(rules) - 10
print(room)
print(len(fit(chat, room)))`,
            why: 'A reply is tokens too, and it comes out of the same window. A prompt that fills the window leaves the model no room to answer.' }
        ]
      },
      {
        id: 'a12l3', title: 'Build: answer from notes', blurb: 'Three stages: score the notes, pick the best, and write the prompt', build: true,
        steps: [
          { t: 'learn', h: 'Notes it was never trained on',
            md: 'A model knows nothing about your own notes. It can read them, though, if they’re in the prompt. When there are too many to fit, a program picks out the few that matter for this question, and sends only those.\n\nThis build is that program. `words_of` turns a sentence into a set of its words, without capitals or punctuation, and `a & b` is the set of things that are in both `a` and `b`. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `score(question, note)`: how many words the question and the note share. Then, for the question in `ask`, print each note with its score in front.',
            starter: AI3_N_HEAD + `
def score(question, note):
    return 0

`,
            expect: '0 The library opens at nine on weekdays.\n1 Late books cost ten pence a day.\n0 The reading group meets on Tuesdays.\n4 Members can borrow six books at a time.\n0 The library is closed on bank holidays.\n0 Guide dogs are welcome in every room.',
            must: [[/words_of\s*\(\s*question\s*\)/, 'Compare `words_of(question)` with `words_of(note)`.']],
            nudge: 'The shared words are `words_of(question) & words_of(note)`, and `len` counts them.',
            hint: '`return len(words_of(question) & words_of(note))`. Then `for note in notes: print(score(ask, note), note)`.',
            sol: AI3_N1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `best(question, n)`, which returns the `n` notes with the highest scores, best first. Make a list of `[score, note]` pairs, sort it with `reverse=True`, and take the notes from the first `n`. Then print the best 2 notes for `ask`.',
            starter: AI3_N1 + `\n`,
            expect: '0 The library opens at nine on weekdays.\n1 Late books cost ten pence a day.\n0 The reading group meets on Tuesdays.\n4 Members can borrow six books at a time.\n0 The library is closed on bank holidays.\n0 Guide dogs are welcome in every room.\nMembers can borrow six books at a time.\nLate books cost ten pence a day.',
            must: [[/def\s+best\s*\(/, 'Define `best(question, n)`.'], [/sort/, 'Sort the pairs, with `reverse=True`, so that the highest score comes first.']],
            nudge: 'A list of pairs sorts by the first thing in each pair, which is the score.',
            hint: 'In `best`: `pairs = []`, then `for note in notes: pairs.append([score(question, note), note])`, `pairs.sort(reverse=True)` and `return [pair[1] for pair in pairs[:n]]`. Then `for note in best(ask, 2): print(note)`.',
            sol: AI3_N2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `build(question)`, which returns the prompt as one string: the rules, a blank line, each of the best 2 notes on a line of its own after `- `, a blank line, `Question: ` and the question, and a last line that says `Answer:`. Then print the prompt for `ask`.',
            starter: AI3_N2 + `\n`,
            expect: '0 The library opens at nine on weekdays.\n1 Late books cost ten pence a day.\n0 The reading group meets on Tuesdays.\n4 Members can borrow six books at a time.\n0 The library is closed on bank holidays.\n0 Guide dogs are welcome in every room.\nMembers can borrow six books at a time.\nLate books cost ten pence a day.\nAnswer from these notes only.\n\n- Members can borrow six books at a time.\n- Late books cost ten pence a day.\n\nQuestion: How many books can members borrow?\nAnswer:',
            must: [[/def\s+build\s*\(/, 'Define `build(question)`.'], [/best\s*\(\s*question\s*,\s*2\s*\)/, 'The notes in the prompt are `best(question, 2)`.']],
            nudge: 'Build the string a piece at a time. `"\\n"` ends a line, and two of them leave a blank line.',
            hint: 'In `build`: `text = rules + "\\n\\n"`, then `for note in best(question, 2): text += "- " + note + "\\n"`, then `text += "\\nQuestion: " + question + "\\n"`, `text += "Answer:"` and `return text`. Then `print(build(ask))`.',
            sol: AI3_N3,
            why: 'That completes Level 3. You’ve built a tokeniser, a transformer block, the measures that say whether training worked, and the program that decides what a model gets to read. Matching on shared words is the simplest way to find the right notes: “Can I bring my dog?” shares nothing useful with the note about guide dogs. Real systems compare meanings, with the vectors from Level 1.' }
        ]
      }
    ]
  }
);
