/* AI from scratch, Level 1: build a small language model in plain Python, one piece at a time.
   Units: text as numbers; a model that writes (counting, sampling, temperature); learning from mistakes (a neuron, a loss, gradient descent);
   and what real models add (embeddings, softmax, and a table of scores that trains itself).
   It runs in the Python engine (lang 'py'), and assumes the first two levels of the Python course: loops, lists, dictionaries and functions.
   Anything random is seeded, so that every run prints the same thing and can be checked. */
var AI_PICK = `def pick(row):
    total = sum(row.values())
    roll = random.random() * total
    for word in row:
        roll -= row[word]
        if roll < 0:
            return word
`;
var AI_TABLE = `table = {
    "the": {"cat": 2, "mat": 1},
    "cat": {"sat": 2},
    "sat": {"on": 2},
    "on": {"the": 2},
    "mat": {"the": 1},
}
`;
var AI_REHEAT = `def reheat(row, t):
    out = {}
    for word in row:
        out[word] = row[word] ** (1 / t)
    return out
`;
var AI_TEXT = `lines = [
    "the cat sat on the mat .",
    "the dog sat on the log .",
    "the cat saw the dog .",
    "the dog saw the cat on the mat .",
]
words = " ".join(lines).split()
`;
var AI_COUNT = `table = {}
for a, b in zip(words, words[1:]):
    if a not in table:
        table[a] = {}
    table[a][b] = table[a].get(b, 0) + 1
`;
var AI_ENC = (decode) => `vocab = sorted(set("tea time"))
to_id = {}
for i, ch in enumerate(vocab):
    to_id[ch] = i

def encode(text):
    out = []
    for ch in text:
        out.append(to_id[ch])
    return out

def decode(ids):
` + decode;
var AI_NEURON = `def neuron(inputs, weights, bias):
    total = bias
    for x, w in zip(inputs, weights):
        total += x * w
    return total
`;
var AI_LOSS = `data = [(1, 2), (2, 4), (3, 6)]

def loss(w):
    total = 0
    for x, y in data:
        guess = w * x
        total += (guess - y) ** 2
    return total / len(data)
`;
var AI_SLOPE = `def slope(w):
    tiny = 0.001
    return (loss(w + tiny) - loss(w)) / tiny
`;
var AI_DOT = `def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total += x * y
    return total
`;
var AI_COS = `def cosine(a, b):
    la = math.sqrt(dot(a, a))
    lb = math.sqrt(dot(b, b))
    return dot(a, b) / (la * lb)
`;
var AI_VEC = `vec = {
    "cat": [0.9, 0.2],
    "dog": [0.8, 0.3],
    "car": [0.1, 0.9],
    "lorry": [0.0, 1.0],
}
`;
var AI_VEC2 = `vec = {
    "tea": [0.9, 0.1, 0.3],
    "bus": [0.1, 0.9, 0.2],
    "juice": [0.7, 0.0, 0.7],
    "coffee": [0.8, 0.2, 0.2],
    "train": [0.2, 0.8, 0.1],
}
`;
var AI_SOFT = `def softmax(scores):
    powers = []
    for s in scores:
        powers.append(math.exp(s))
    total = sum(powers)
    out = []
    for p in powers:
        out.append(p / total)
    return out
`;
/* a2l3: the text generator, stage by stage */
var AI_B0 = `import random

` + AI_TEXT + `
` + AI_PICK + `
table = {}
`;
var AI_B1 = `import random

` + AI_TEXT + `
` + AI_PICK + `
` + AI_COUNT + `
print(len(table))
print(table["sat"])
`;
var AI_B2 = AI_B1 + `
random.seed(10)
word = "the"
out = [word]
for i in range(12):
    word = pick(table[word])
    out.append(word)
print(" ".join(out))
`;
var AI_B3 = AI_B2 + `
` + AI_REHEAT + `
def write(t):
    word = "the"
    out = [word]
    while word != "." and len(out) < 20:
        word = pick(reheat(table[word], t))
        out.append(word)
    return " ".join(out)

random.seed(8)
print(write(0.3))
print(write(0.3))
print(write(4))
print(write(4))
`;
/* a4l3: a table of scores that trains itself */
var AI_M_HEAD = `import math
import random

names = ["mina", "nami", "anna", "mani",
         "nina", "amin", "iman", "aman"]
vocab = [".", "a", "i", "m", "n"]

` + AI_SOFT + `
def pick(chances):
    roll = random.random()
    for i in range(len(chances)):
        roll -= chances[i]
        if roll < 0:
            return i
    return len(chances) - 1
`;
var AI_M0 = AI_M_HEAD + `
pairs = []
`;
var AI_M1 = AI_M_HEAD + `
pairs = []
for name in names:
    text = "." + name + "."
    for a, b in zip(text, text[1:]):
        pairs.append((vocab.index(a), vocab.index(b)))

print(len(pairs))
print(pairs[:3])
`;
var AI_M_TRAIN = (update) => `
scores = []
for i in range(5):
    scores.append([0.0] * 5)

rate = 0.5
for lap in range(1, 31):
    total = 0
    for a, b in pairs:
        chances = softmax(scores[a])
        total += -math.log(chances[b])
` + update + `    if lap in [1, 10, 30]:
        print(lap, round(total / len(pairs), 2))
`;
var AI_M2 = AI_M1 + AI_M_TRAIN(`        for j in range(5):
            target = 1 if j == b else 0
            scores[a][j] -= rate * (chances[j] - target)
`);
var AI_M3 = AI_M2 + `
random.seed(10)
for n in range(5):
    word = ""
    at = 0
    while True:
        at = pick(softmax(scores[at]))
        if at == 0 or len(word) > 8:
            break
        word += vocab[at]
    print(word)
`;
var COURSE_AI = {
  id: 'ai', lang: 'py', name: 'AI from scratch', file: 'model.py', main: 'model.py',
  says: 'Build a language model, one small piece at a time',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'a1', title: 'Text as numbers',
      lessons: [
        {
          id: 'a1l1', title: 'Guess the next word', blurb: 'The one thing a language model does',
          steps: [
            { t: 'learn', h: 'A machine that guesses',
              md: 'A language model does one thing: it looks at some text and guesses what comes next. Chatbots, autocomplete and translation tools are all built on that one trick, repeated a piece at a time.\n\nNobody writes its rules by hand. It learns them from examples, which is called training. Here is the idea at its smallest: go through a text, and note every word that follows `the`.',
              code: `text = "the cat sat on the mat the cat ran"
words = text.split()

after_the = []
for i in range(len(words) - 1):
    if words[i] == "the":
        after_the.append(words[i + 1])

print(after_the)` },
            { t: 'choice', q: 'What does a language model do, at its core?',
              opts: ['Guesses what comes next in a piece of text', 'Looks answers up in a database', 'Follows grammar rules written by hand', 'Searches the internet for matching pages'], a: 0,
              why: 'Everything else is built on that. A long answer is one guess after another, each added to the text before the next is made.' },
            { t: 'learn', h: 'From a list to a count',
              md: 'A list of what followed isn’t much use until it’s counted. A dictionary does that: each word is a key, and its value is how many times it turned up.\n\n`counts.get(word, 0)` reads the count so far, or 0 for a word that hasn’t been seen yet.',
              code: `after_the = ["cat", "mat", "cat"]

counts = {}
for word in after_the:
    counts[word] = counts.get(word, 0) + 1

print(counts)` },
            { t: 'choice', q: 'What does this print?', code: `seen = ["a", "b", "a", "a"]\ncounts = {}\nfor s in seen:\n    counts[s] = counts.get(s, 0) + 1\nprint(counts)`, mono: true,
              opts: [`{'a': 3, 'b': 1}`, `{'a': 1, 'b': 1}`, `['a', 'b', 'a', 'a']`, `{'a': 4}`], a: 0,
              why: 'Each time a letter comes round, its count goes up by one. `a` is seen three times and `b` once.' },
            { t: 'learn', h: 'Counts into chances',
              md: 'A model doesn’t answer with one word. It gives every word it knows a chance of being next, called a probability: a number from 0 to 1. Together they add up to 1.\n\nTo turn a count into a probability, divide it by the total.',
              code: `counts = {"cat": 2, "mat": 1}
total = sum(counts.values())

for word in counts:
    print(word, round(counts[word] / total, 2))` },
            { t: 'blank', q: 'Add up every count in the dictionary', code: `counts = {"cat": 2, "mat": 1}\ntotal = ___(counts.values())`, gaps: ['sum'],
              opts: ['sum', 'len', 'max', 'count'],
              why: '`len` would say how many different words there are. `sum` adds their counts together, which is the number to divide by.' },
            { t: 'code', q: 'These are the words that followed `she` in a training text, with how often. Print the most likely next word. Then, on a second line, print its probability, rounded to 2 places.',
              starter: `counts = {"said": 6, "was": 3, "ran": 1}\n\n`,
              expect: 'said\n0.6',
              vary: { name: 'counts', cases: [['{"is": 1, "went": 4, "had": 3}', 'went\n0.5'], ['{"saw": 2, "sat": 2, "ran": 4}', 'ran\n0.5']] },
              nudge: 'Two things to find: the word with the biggest count, and that count divided by the total of all the counts.',
              hint: '`best = max(counts, key=counts.get)` finds the word with the biggest count. Then `total = sum(counts.values())`, `print(best)` and `print(round(counts[best] / total, 2))`.',
              sol: `counts = {"said": 6, "was": 3, "ran": 1}

best = max(counts, key=counts.get)
total = sum(counts.values())
print(best)
print(round(counts[best] / total, 2))` }
          ]
        },
        {
          id: 'a1l2', title: 'Tokens', blurb: 'Cut text into pieces, and give each piece a number',
          steps: [
            { t: 'learn', h: 'Models read numbers',
              md: 'A model does arithmetic, and arithmetic needs numbers. So before anything else, text is cut into pieces called tokens, and each token is swapped for a number, its id. The list of every token a model knows is its vocabulary.\n\nThe simplest tokens are single characters.',
              code: `text = "hello"
vocab = sorted(set(text))
print(vocab)

ids = {}
for i, ch in enumerate(vocab):
    ids[ch] = i
print(ids)` },
            { t: 'choice', q: 'What is a model’s vocabulary?',
              opts: ['Every token it knows, each with an id', 'The text it was trained on', 'The longest answer it can give', 'A list of words it must never use'], a: 0,
              why: 'A model can only read and write tokens from its vocabulary. Anything else has to be spelt out of smaller pieces that are in it.' },
            { t: 'learn', h: 'There and back',
              md: 'Turning text into ids is called encoding. Turning ids back into text is decoding. A model only ever sees the ids: text is encoded on the way in, and its answer is decoded on the way out.',
              code: AI_ENC(`    out = ""
    for i in ids:
        out += vocab[i]
    return out

print(vocab)
print(encode("mite"))
print(decode([5, 2, 1, 4]))`) },
            { t: 'choice', q: 'What does this print?', code: `vocab = ["a", "n", "t"]\nids = [2, 0, 1]\nout = ""\nfor i in ids:\n    out += vocab[i]\nprint(out)`, mono: true,
              opts: ['tan', 'ant', '201', 'nat'], a: 0,
              why: 'Id 2 is `t`, id 0 is `a` and id 1 is `n`. Decoding looks each id up in the vocabulary, in order.' },
            { t: 'learn', h: 'Words, characters, or something between',
              md: 'Whole words make short lists of tokens, but the vocabulary is enormous, and a word the model never met has no id at all. Single characters need a tiny vocabulary, but every sentence becomes a very long list.\n\nReal models split the difference. Their tokens are pieces of words, tens or hundreds of thousands of them, so that common words are one token and rare ones are spelt from a few.',
              code: `text = "the cat sat on the mat"

print(len(text.split()), "word tokens")
print(len(set(text.split())), "different words")
print(len(text), "character tokens")
print(len(set(text)), "different characters")` },
            { t: 'choice', q: 'Why do real models use pieces of words as their tokens?',
              opts: ['A modest vocabulary can still spell any word', 'Pieces of words are easier for people to read', 'Whole words can’t be given ids', 'It makes every sentence the same length'], a: 0,
              why: 'A new or rare word is built from pieces the model already knows, so nothing is ever outside its vocabulary.' },
            { t: 'blank', q: 'List each different character once, in order', code: `text = "hello"\nvocab = sorted(___(text))`, gaps: ['set'],
              opts: ['set', 'list', 'len', 'dict'],
              why: 'A set keeps one of each thing. `sorted` then puts them in order, so that every character gets the same id on every run.' },
            { t: 'code', q: 'Finish `decode`, so that it turns a list of ids back into text. The last two lines then print a word’s ids, and the word again.',
              starter: AI_ENC(`    # turn the ids back into text
    return ""

word = "mite"
print(encode(word))
print(decode(encode(word)))
`),
              expect: '[4, 3, 5, 2]\nmite',
              vary: { name: 'word', cases: [['"team"', '[5, 2, 1, 4]\nteam'], ['"at"', '[1, 5]\nat']] },
              nudge: 'An id is a position in `vocab`. Decoding looks each one up, and joins what it finds.',
              hint: 'In `decode`: `out = ""`, then `for i in ids:` with `out += vocab[i]` inside, then `return out`.',
              sol: AI_ENC(`    out = ""
    for i in ids:
        out += vocab[i]
    return out

word = "mite"
print(encode(word))
print(decode(encode(word)))`) }
          ]
        },
        {
          id: 'a1l3', title: 'What follows what', blurb: 'A table of pairs is already a model',
          steps: [
            { t: 'learn', h: 'Pairs',
              md: 'To learn what follows what, a text is read two tokens at a time. `zip(words, words[1:])` lines the list up against a copy of itself that starts one place later, which gives every token beside the one that came next.',
              code: `words = "the cat sat on the mat".split()

for a, b in zip(words, words[1:]):
    print(a, "->", b)` },
            { t: 'choice', q: 'A text has 6 words. How many pairs does `zip(words, words[1:])` give?',
              opts: ['5', '6', '3', '12'], a: 0,
              why: 'Every word except the last has a word after it. The last one has nothing to pair with.' },
            { t: 'learn', h: 'A table of counts',
              md: 'Now count the pairs. The table is a dictionary of dictionaries: one row for each word, holding the words that followed it and how often.\n\nThis table is a whole language model. It’s called a bigram model, because it looks at tokens two at a time.',
              code: `words = "the cat sat on the mat".split()

table = {}
for a, b in zip(words, words[1:]):
    if a not in table:
        table[a] = {}
    table[a][b] = table[a].get(b, 0) + 1

print(table["the"])
print(table["sat"])` },
            { t: 'choice', q: 'A bigram model is asked what follows `sat`. What does it look at?',
              opts: ['Only the row for sat', 'The whole sentence so far', 'Every row in the table', 'The original training text'], a: 0,
              why: 'One token back is all it has. Whatever came before `sat` makes no difference to its guess.' },
            { t: 'learn', h: 'Its blind spot',
              md: 'That’s the weakness. To a bigram model, the word after `the` is the same guess whether the sentence was about cats or about tax. It can’t follow a thought.\n\nReal models look back over thousands of tokens at once, which is called their context window. But the job is the one you’ve just built: tokens in, a chance for each possible next token out.' },
            { t: 'choice', q: 'What is the main weakness of a bigram model?',
              opts: ['It only remembers one token back', 'It can’t count above two', 'It needs the internet to work', 'It can only read numbers'], a: 0,
              why: 'With so short a memory it can produce likely pairs of words, but never a sentence that holds together.' },
            { t: 'blank', q: 'Pair every word with the word after it', code: `for a, b in zip(words, words[___]):\n    print(a, b)`, gaps: ['1:'],
              opts: ['1:', ':1', '-1', '0'],
              why: '`words[1:]` is the list from its second item onwards, so each word lines up with its neighbour.' },
            { t: 'code', q: 'Build the table for this text: for each word, a dictionary counting the words that follow it. Then print the row for the first word of the text.',
              starter: `text = "the cat sat on the mat the dog sat on the log the cat saw the dog"\nwords = text.split()\n\ntable = {}\n`,
              expect: `{'cat': 2, 'mat': 1, 'dog': 2, 'log': 1}`,
              vary: { name: 'text', cases: [['"a b a c a b"', `{'b': 2, 'c': 1}`], ['"go go stop go slow"', `{'go': 1, 'stop': 1, 'slow': 1}`]] },
              must: [[/zip\s*\(|range\s*\(/, 'Go through the words in pairs, with `for a, b in zip(words, words[1:]):`.']],
              nudge: 'Each pair adds one to a count. The row for a word has to exist before anything can be counted in it.',
              hint: '`for a, b in zip(words, words[1:]):`, and inside it `if a not in table: table[a] = {}`, then `table[a][b] = table[a].get(b, 0) + 1`. After the loop: `print(table[words[0]])`.',
              sol: `text = "the cat sat on the mat the dog sat on the log the cat saw the dog"
words = text.split()

table = {}
for a, b in zip(words, words[1:]):
    if a not in table:
        table[a] = {}
    table[a][b] = table[a].get(b, 0) + 1

print(table[words[0]])` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'a2', title: 'A model that writes',
      lessons: [
        {
          id: 'a2l1', title: 'Picking with chance', blurb: 'Why the most likely word is the wrong choice',
          steps: [
            { t: 'learn', h: 'Always the favourite',
              md: 'To write, a model predicts a token, adds it to the text, and predicts again from there. The obvious rule is to take the most likely token every time.\n\nRun it, and see where that leads.',
              code: AI_TABLE + `
word = "the"
out = [word]
for i in range(8):
    row = table[word]
    word = max(row, key=row.get)
    out.append(word)

print(" ".join(out))` },
            { t: 'choice', q: 'Why does always taking the most likely word give such dull text?',
              opts: ['The same choices come round again, so it loops', 'The most likely word is usually wrong', 'The table runs out of words', 'Likely words are too long'], a: 0,
              why: 'From `the` it always goes to `cat`, and from there it can only come back the same way. Nothing ever sends it down a different path.' },
            { t: 'learn', h: 'A weighted dice',
              md: 'So models pick by chance, in proportion to the counts. Picture the counts laid end to end along a line: `cat` takes two units and `mat` takes one. `random.random()` gives a number from 0 up to 1, so `roll` lands somewhere along the line, and whichever word it lands in wins.\n\n`random.seed(3)` makes the dice fall the same way on every run, which is what lets a result be checked.',
              code: `import random
random.seed(3)

` + AI_PICK + `
row = {"cat": 2, "mat": 1}
picks = []
for i in range(12):
    picks.append(pick(row))

print(picks.count("cat"), "cats")
print(picks.count("mat"), "mats")` },
            { t: 'choice', q: 'A row holds `{"a": 3, "b": 1}`. How often does `pick` choose `a`?',
              opts: ['About three times in four', 'Every time', 'Half the time', 'About one time in three'], a: 0,
              why: 'The counts add up to 4, and `a` owns 3 of them. Over many picks it wins about three quarters of the time.' },
            { t: 'learn', h: 'Why seed the dice?',
              md: 'A computer’s random numbers come from a formula, and the seed is where the formula starts. The same seed gives the same numbers, in the same order, every time.\n\nThat’s useful well beyond lessons. It’s how people who train models repeat an experiment exactly, and why some chat tools let you set a seed to get the same answer twice.',
              code: `import random

random.seed(1)
print(random.randint(1, 6), random.randint(1, 6))

random.seed(1)
print(random.randint(1, 6), random.randint(1, 6))` },
            { t: 'blank', q: 'Land somewhere along the line of counts', code: `total = sum(row.values())\nroll = random.___() * total`, gaps: ['random'],
              opts: ['random', 'seed', 'choice', 'roll'],
              why: '`random.random()` gives a number from 0 up to, but not including, 1. Multiplying by the total stretches it along the whole line.' },
            { t: 'code', q: 'Write `pick(row)`. It takes a dictionary of counts and returns one of its words, chosen by chance in proportion to the counts. The lines underneath pick 2,000 times and check that `tea` comes up about three times in four.',
              starter: `import random
random.seed(1)

def pick(row):
    # choose a word, in proportion to its count
    return ""

row = {"tea": 3, "jam": 1}
teas = 0
for i in range(2000):
    if pick(row) == "tea":
        teas += 1

share = teas / 2000
print(0.7 < share < 0.8)
`,
              expect: 'True', hideGoal: true,
              vary: { name: 'row', cases: [['{"jam": 1, "tea": 3}', 'True'], ['{"tea": 6, "jam": 1, "bun": 1}', 'True']] },
              must: [[/random\.(random|uniform|randint|randrange)\s*\(/, 'Roll the dice with `random.random()`, and stretch it along the line: `roll = random.random() * total`.']],
              mustNot: [[/random\.choice\s*\(/, '`random.choice` gives every word the same chance. Use the counts: roll along the line, and walk through the words until the roll is used up.']],
              nudge: 'Lay the counts along a line, land on it at random, and walk along from the start until you pass the landing point.',
              hint: 'In `pick`: `total = sum(row.values())`, `roll = random.random() * total`, then `for word in row:` with `roll -= row[word]` and `if roll < 0: return word` inside.',
              sol: `import random
random.seed(1)

` + AI_PICK + `
row = {"tea": 3, "jam": 1}
teas = 0
for i in range(2000):
    if pick(row) == "tea":
        teas += 1

share = teas / 2000
print(0.7 < share < 0.8)`,
              why: 'The answer isn’t exactly three quarters, and it never will be: that’s chance. Over a couple of thousand picks it comes close, which is all the check asks.' }
          ]
        },
        {
          id: 'a2l2', title: 'Temperature', blurb: 'One dial, from safe to surprising',
          steps: [
            { t: 'learn', h: 'Safe or surprising',
              md: 'Chat tools have a setting called temperature. Turned down, the model keeps to its likeliest tokens: safe, and a bit repetitive. Turned up, unlikely tokens get more of a chance: livelier, and more often wrong.\n\nWith counts, the dial is one line. Raise every count to the power `1 / t`. Below 1 that stretches the gaps between them, and above 1 it shrinks them.',
              code: AI_REHEAT + `
row = {"cat": 8, "mat": 2}
for t in [0.5, 1, 2]:
    hot = reheat(row, t)
    total = sum(hot.values())
    print(t, round(hot["cat"] / total, 2))` },
            { t: 'choice', q: 'The temperature is turned down low. What happens to the text?',
              opts: ['It keeps to the most likely words', 'It gets longer', 'Every word becomes equally likely', 'The model stops using its table'], a: 0,
              why: 'A low temperature stretches the gap between the favourite and the rest, so the favourite wins nearly every time.' },
            { t: 'learn', h: 'The two ends of the dial',
              md: 'Push the dial to its ends, and you get the two rules from the last lesson. Close to 0, the favourite takes almost all the chance, which is the looping model. Very high, the counts stop mattering and every word is as likely as any other.\n\nGood writing lives in between, which is why most tools sit somewhere near 1.',
              code: AI_REHEAT + `
row = {"cat": 8, "mat": 2}
for t in [0.1, 10]:
    hot = reheat(row, t)
    total = sum(hot.values())
    print(t, round(hot["cat"] / total, 2))` },
            { t: 'choice', q: 'At a very high temperature, what does a model’s choice of next word look like?',
              opts: ['Nearly a free choice between all the words', 'Always the single most likely word', 'Always the least likely word', 'The same as at a temperature of 1'], a: 0,
              why: 'The gaps between the counts shrink towards nothing. The text turns into a jumble, because what the model learned is hardly being used.' },
            { t: 'learn', h: 'The same dice, reheated',
              md: 'Temperature doesn’t replace the dice. It changes the row before the dice is rolled: `pick(reheat(row, t))`.\n\nBoth lines below use the same seed, so the dice lands in the same places, and only the temperature differs. At 0.3 nearly every pick is the favourite. At 3 the others get a real look in.',
              code: `import random

` + AI_PICK + `
` + AI_REHEAT + `
row = {"cat": 6, "mat": 3, "dog": 1}
for t in [0.3, 3]:
    random.seed(17)
    out = []
    for i in range(10):
        out.append(pick(reheat(row, t)))
    print(t, " ".join(out))` },
            { t: 'blank', q: 'Stretch or shrink a count by the temperature', code: `def reheat(row, t):\n    out = {}\n    for word in row:\n        out[word] = row[word] ** (1 / ___)\n    return out`, gaps: ['t'],
              opts: ['t', 'row', 'word', '2'],
              why: 'A temperature of 0.5 squares each count, and a temperature of 2 takes its square root.' },
            { t: 'code', q: 'Write `reheat(row, t)`. It returns a new dictionary, with every count raised to the power `1 / t`. The loop underneath then prints the chance of `tea` at a temperature of 0.5 and of 2.',
              starter: `def reheat(row, t):
    # a new dictionary, with each count changed
    return row

row = {"tea": 9, "jam": 1}
for t in [0.5, 2]:
    hot = reheat(row, t)
    total = sum(hot.values())
    print(round(hot["tea"] / total, 2))
`,
              expect: '0.99\n0.75',
              vary: { name: 'row', cases: [['{"tea": 4, "jam": 1}', '0.94\n0.67'], ['{"tea": 1, "jam": 1}', '0.5\n0.5']] },
              nudge: 'Build a new dictionary a word at a time. Each new value is the old count, raised to a power.',
              hint: 'In `reheat`: `out = {}`, then `for word in row:` with `out[word] = row[word] ** (1 / t)` inside, then `return out`.',
              sol: AI_REHEAT + `
row = {"tea": 9, "jam": 1}
for t in [0.5, 2]:
    hot = reheat(row, t)
    total = sum(hot.values())
    print(round(hot["tea"] / total, 2))` }
          ]
        },
        {
          id: 'a2l3', title: 'Build: a tiny text generator', blurb: 'Three stages: train it, make it write, give it a dial', build: true,
          steps: [
            { t: 'learn', h: 'Your first language model',
              md: 'This build puts the pieces together into a program that learns from a text, and then writes text of its own. It’s the same loop that a chatbot runs: predict a token, add it, and predict again.\n\nThe training text is four short sentences, joined into one list of words, with each full stop as a token of its own. It’s built in three stages, and your code carries over from each stage to the next. `pick` is the function you wrote two lessons ago.' },
            { t: 'code', q: 'Stage 1. Train it. Fill `table`, so that each word has a dictionary counting the words that follow it. Then print how many rows the table has, and the row for `sat`.',
              starter: AI_B0,
              expect: `9\n{'on': 2}`,
              must: [[/zip\s*\(|range\s*\(/, 'Go through the words in pairs, with `for a, b in zip(words, words[1:]):`.']],
              nudge: 'It’s the table from “What follows what”: one pair at a time, one count at a time.',
              hint: 'Under `table = {}`: `for a, b in zip(words, words[1:]):`, with `if a not in table: table[a] = {}` and `table[a][b] = table[a].get(b, 0) + 1` inside. Then `print(len(table))` and `print(table["sat"])`.',
              sol: AI_B1 },
            { t: 'code', carry: true, q: 'Stage 2. Make it write. Underneath, set the seed to 10 with `random.seed(10)`. Start from the word `the`, and add 12 more words, each picked from the row of the word before. Print all 13 on one line, with spaces between.',
              starter: AI_B1 + `\n`,
              expect: `9\n{'on': 2}\nthe dog . the cat on the dog sat on the cat on`,
              must: [[/random\.seed\s*\(\s*10\s*\)/, 'Set the seed first, with `random.seed(10)`, so that the dice falls the same way each time.'], [/pick\s*\(/, 'Choose each next word with `pick(table[word])`.']],
              nudge: 'Keep the latest word in a variable. Each turn of the loop replaces it with a pick from its own row, and adds that to a list.',
              hint: '`random.seed(10)`, `word = "the"`, `out = [word]`. Then `for i in range(12):` with `word = pick(table[word])` and `out.append(word)` inside. Last: `print(" ".join(out))`.',
              sol: AI_B2 },
            { t: 'code', carry: true, q: 'Stage 3. Give it a dial. Add `reheat(row, t)` from the last lesson. Then write `write(t)`: it starts from `the`, keeps picking from the reheated row of the latest word, and stops after a full stop or at 20 words. It returns the words joined by spaces. Last, set the seed to 8, and print `write(0.3)` twice and `write(4)` twice.',
              starter: AI_B2 + `\n`,
              expect: `9\n{'on': 2}\nthe dog . the cat on the dog sat on the cat on\nthe cat on the dog sat on the cat saw the mat .\nthe cat on the cat sat on the dog .\nthe cat sat on the dog .\nthe dog .`,
              must: [[/def\s+write\s*\(/, 'Write a function called `write`, which takes the temperature: `def write(t):`.'], [/def\s+reheat\s*\(/, 'Add the `reheat(row, t)` function from the last lesson.'], [/random\.seed\s*\(\s*8\s*\)/, 'Set the seed to 8, with `random.seed(8)`, just before the four prints.']],
              nudge: 'It’s the writing loop from stage 2 inside a function, with two changes: the row is reheated before the pick, and the loop knows when to stop.',
              hint: '`def reheat(row, t):` as before. `def write(t):` starts with `word = "the"` and `out = [word]`, then `while word != "." and len(out) < 20:` with `word = pick(reheat(table[word], t))` and `out.append(word)` inside, and ends `return " ".join(out)`. Then `random.seed(8)` and the four prints.',
              sol: AI_B3,
              why: 'That’s a working language model: it was trained on a text, and it writes sentences that were never in it. Real ones differ in scale and in how far back they look, not in the loop.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'a3', title: 'Learning from mistakes',
      lessons: [
        {
          id: 'a3l1', title: 'A neuron', blurb: 'The small calculator that big models are made of',
          steps: [
            { t: 'learn', h: 'Counting isn’t enough',
              md: 'A table of counts can’t stretch. Show it a pair of words it never saw, and it has nothing to say. Modern models swap the table for a network of tiny calculators called neurons, which can give a sensible answer about things they’ve never met.\n\nA neuron takes some numbers in. It multiplies each one by a weight, adds them up with one more number called the bias, and passes the answer on.',
              code: AI_NEURON + `
print(neuron([2, 3], [0.5, -1], 4))` },
            { t: 'choice', q: 'A neuron has the weights `[2, 1]` and a bias of 1. It’s given the inputs `[3, 4]`. What comes out?',
              opts: ['11', '10', '14', '24'], a: 0,
              why: '3 times 2 is 6, and 4 times 1 is 4. Add the bias of 1, and the total is 11.' },
            { t: 'learn', h: 'The weights are what gets learned',
              md: 'The code of a neuron never changes. What it does depends entirely on its weights and its bias. Here the same neuron looks at the same day three times, and with different weights it cares about different things.\n\nThose numbers are a model’s parameters. A large language model has billions of them, and training means finding good values for them all.',
              code: AI_NEURON + `
day = [0.9, 0.2]   # cloud, wind

print(neuron(day, [1, 0], 0))
print(neuron(day, [0, 1], 0))
print(neuron(day, [2, -1], 0))` },
            { t: 'choice', q: 'What are a model’s parameters?',
              opts: ['Its weights and biases: the numbers that training adjusts', 'The text it was trained on, word for word', 'The questions people ask it when it’s running', 'The lines of code its program is written in'], a: 0,
              why: 'Everything a model has learned is held in those numbers. The code around them is short, and the same for every model of its kind.' },
            { t: 'learn', h: 'Squashing the answer',
              md: 'A neuron’s total can be any size. Often it’s then squashed into a fixed range, so that it can be read as a chance. This function, called a sigmoid, turns any number into one between 0 and 1.\n\nSteps like this are what let a stack of neurons learn patterns that a simple sum never could.',
              code: `import math

def squash(x):
    return 1 / (1 + math.exp(-x))

for x in [-4, 0, 4]:
    print(x, round(squash(x), 2))` },
            { t: 'blank', q: 'Multiply each input by its own weight', code: `total = bias\nfor x, w in zip(inputs, weights):\n    total += x * ___`, gaps: ['w'],
              opts: ['w', 'x', 'bias', 'total'],
              why: 'Each input has a weight of its own. A big weight makes that input matter more, and a negative one turns it against the total.' },
            { t: 'code', q: 'Write `neuron(inputs, weights, bias)`. It multiplies each input by its weight, adds the results together with the bias, and returns the total.',
              starter: `def neuron(inputs, weights, bias):
    # multiply, add up, and add the bias
    return 0

print(neuron([1, 2, 3], [0.5, 0.5, 2], 1))
print(neuron([4], [-1], 0.5))
`,
              expect: '8.5\n-3.5',
              must: [[/for\s|sum\s*\(/, 'Go through the inputs and weights together, with `for x, w in zip(inputs, weights):`.']],
              nudge: 'Start the total at the bias. Then every input adds its own share: itself times its weight.',
              hint: '`total = bias`, then `for x, w in zip(inputs, weights):` with `total += x * w` inside, then `return total`.',
              sol: AI_NEURON + `
print(neuron([1, 2, 3], [0.5, 0.5, 2], 1))
print(neuron([4], [-1], 0.5))` }
          ]
        },
        {
          id: 'a3l2', title: 'How wrong?', blurb: 'One number that says how badly a model is doing',
          steps: [
            { t: 'learn', h: 'A score for being wrong',
              md: 'Before a model can improve, something has to say how wrong it is, as a single number. That number is the loss.\n\nHere the model is one weight, and its guess for `x` is `w * x`. The loss squares each miss, so that a big miss counts for much more than a small one and a miss in either direction counts the same. Then it takes the average.',
              code: AI_LOSS + `
print(round(loss(1), 2))
print(round(loss(2), 2))` },
            { t: 'choice', q: 'A model’s loss is 0. What does that mean?',
              opts: ['Every guess matched its answer exactly', 'The model hasn’t been trained', 'Every guess was wrong', 'There was no data to check against'], a: 0,
              why: 'The loss adds up the misses. It can only be 0 when there aren’t any.' },
            { t: 'learn', h: 'Trying weights by hand',
              md: 'With a loss, weights can be compared. Try a few, and the best one is the one with the lowest loss. For this data it’s 2, because every answer is twice its `x`.',
              code: AI_LOSS + `
for w in [0, 1, 2, 3]:
    print(w, round(loss(w), 2))` },
            { t: 'choice', q: 'Four weights were tried, and their losses came out as 18.67, 4.67, 0.0 and 4.67. Which weight is best?',
              opts: ['The third, with a loss of 0.0', 'The first, with a loss of 18.67', 'The second and fourth equally', 'There’s no way to tell'], a: 0,
              why: 'Lower is better. A loss of 0 means that weight predicts every example perfectly.' },
            { t: 'learn', h: 'Why not just try them all?',
              md: 'For one weight, trying a handful of values works. A real model has billions of weights, and the number of combinations is beyond any computer.\n\nSo training needs a cleverer question. Not “which value is best?”, but “from where I am now, which way is down?” That’s the next lesson.' },
            { t: 'blank', q: 'Square the miss, so that both directions count the same', code: `guess = w * x\ntotal += (guess - y) ** ___`, gaps: ['2'],
              opts: ['2', '0', '-1', 'w'],
              why: 'Squaring makes every miss positive, and makes a miss of 10 count a hundred times more than a miss of 1.' },
            { t: 'code', q: 'Finish `loss(w)` for this data. The guess for each `x` is `w * x`. Add up the squared misses, and return their average. Then the two prints show the loss for a weight of 2 and of 5.',
              starter: `data = [(1, 5), (2, 10), (4, 20)]

def loss(w):
    total = 0
    # add up the squared misses
    return total

print(round(loss(2), 2))
print(round(loss(5), 2))
`,
              expect: '63.0\n0.0',
              vary: { name: 'data', cases: [['[(1, 3), (2, 6)]', '2.5\n10.0'], ['[(3, 15)]', '81.0\n0.0']] },
              nudge: 'For each example: make the guess, see how far off it is, and square that. The average is the total divided by how many examples there are.',
              hint: 'Inside `loss`: `for x, y in data:` with `total += (w * x - y) ** 2` inside, then `return total / len(data)`.',
              sol: `data = [(1, 5), (2, 10), (4, 20)]

def loss(w):
    total = 0
    for x, y in data:
        total += (w * x - y) ** 2
    return total / len(data)

print(round(loss(2), 2))
print(round(loss(5), 2))` }
          ]
        },
        {
          id: 'a3l3', title: 'Downhill', blurb: 'How modern models are trained',
          steps: [
            { t: 'learn', h: 'Which way is down?',
              md: 'Picture the loss as a valley, with the best weight at the bottom. From any spot, you can find the way down by taking a tiny step and seeing whether the ground rose or fell. That’s the slope.\n\nA negative slope means that raising the weight lowers the loss. A positive slope means the opposite. Either way, the rule is to move against the slope.',
              code: AI_LOSS + `
` + AI_SLOPE + `
print(round(slope(0), 1))
print(round(slope(4), 1))` },
            { t: 'choice', q: 'The slope at the current weight is positive. Which way should the weight move?',
              opts: ['Down: make it smaller', 'Up: make it bigger', 'It shouldn’t move at all', 'It should be set back to 0'], a: 0,
              why: 'A positive slope says that the loss rises as the weight does. So the way down is the other way.' },
            { t: 'learn', h: 'One step, then many',
              md: 'Move the weight a little, against the slope. Then measure the slope again from the new spot, and repeat. That loop is called gradient descent, and, in one form or another, it’s how every modern language model is trained. The slope is called the gradient, and `rate`, the size of each step, is the learning rate.\n\nThe weight starts at 0. Watch it home in on 2, while the loss falls away.',
              code: AI_LOSS + `
` + AI_SLOPE + `
w = 0
rate = 0.05
for step in range(20):
    w = w - rate * slope(w)
    if step % 5 == 4:
        print(step + 1, round(w, 3), round(loss(w), 4))` },
            { t: 'choice', q: 'What goes wrong when the learning rate is far too big?',
              opts: ['Each step overshoots, and the loss can grow', 'The weight never moves', 'Training finishes in one step', 'The data gets changed'], a: 0,
              why: 'A giant step leaps across the valley and lands higher up the other side. Each leap after that can be worse than the last.' },
            { t: 'learn', h: 'Too big, and too small',
              md: 'Here are five steps at two bad rates. At 0.25 each step overshoots further than the one before, and the weight flies off. At 0.001 the steps are so timid that it has barely left the start.\n\nPicking a good learning rate is one of the real crafts of training a model.',
              code: AI_LOSS + `
` + AI_SLOPE + `
for rate in [0.25, 0.001]:
    w = 0
    for step in range(5):
        w = w - rate * slope(w)
    print(rate, round(w, 2))` },
            { t: 'blank', q: 'Take one step downhill', code: `w = w - rate * ___(w)`, gaps: ['slope'],
              opts: ['slope', 'loss', 'round', 'print'],
              why: 'The slope says which way is up, and how steeply. Subtracting it moves the weight the other way.' },
            { t: 'code', q: 'Train it. The data follows a rule that you’re not told. Start with a weight of 0, and take 50 steps of gradient descent with a rate of 0.02. Then print the weight, rounded to 2 places.',
              starter: `data = [(1, 3), (2, 6), (3, 9), (4, 12)]

def loss(w):
    total = 0
    for x, y in data:
        total += (w * x - y) ** 2
    return total / len(data)

` + AI_SLOPE + `
w = 0
rate = 0.02
`,
              expect: '3.0', hideGoal: true,
              vary: { name: 'data', cases: [['[(2, 8), (3, 12)]', '4.0'], ['[(1, -2), (3, -6), (4, -8)]', '-2.0']] },
              must: [[/slope\s*\(/, 'Each step uses the slope at the current weight: `w = w - rate * slope(w)`.'], [/for\s|while\s/, 'Take the 50 steps in a loop: `for step in range(50):`.']],
              nudge: 'One line does a step. A loop does it fifty times.',
              hint: '`for step in range(50):` with `w = w - rate * slope(w)` inside. After the loop: `print(round(w, 2))`.',
              sol: `data = [(1, 3), (2, 6), (3, 9), (4, 12)]

def loss(w):
    total = 0
    for x, y in data:
        total += (w * x - y) ** 2
    return total / len(data)

` + AI_SLOPE + `
w = 0
rate = 0.02
for step in range(50):
    w = w - rate * slope(w)

print(round(w, 2))`,
              why: 'Nobody told the program that the rule was “three times”. It found the weight by rolling downhill, which is all that training a model is.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'a4', title: 'What real models add',
      lessons: [
        {
          id: 'a4l1', title: 'Meaning as direction', blurb: 'Give each word a list of numbers, and compare them',
          steps: [
            { t: 'learn', h: 'A list of numbers for every word',
              md: 'An id says which token this is, and nothing about what it means. So a model gives each token a list of numbers, called an embedding, and learns values that put related tokens close together. Real ones have hundreds or thousands of numbers each. Two are enough to see the idea: here the first is roughly “animal”, and the second “vehicle”.\n\nThe dot product multiplies two lists pair by pair, and adds up. It’s large when both lists are big in the same places.',
              code: AI_VEC + `
` + AI_DOT + `
print(round(dot(vec["cat"], vec["dog"]), 2))
print(round(dot(vec["cat"], vec["car"]), 2))` },
            { t: 'choice', q: 'What does an embedding give a model that a plain id can’t?',
              opts: ['A sense of which tokens are alike', 'A shorter way to store text', 'The spelling of each word', 'A count of how common a word is'], a: 0,
              why: 'Ids 7 and 8 are no more alike than ids 7 and 7,000. Embeddings that sit close together mean tokens that can be treated in similar ways.' },
            { t: 'learn', h: 'A fairer comparison',
              md: 'A dot product is also bigger just because the numbers are bigger. Dividing by the length of each list removes that, and leaves only the direction. The result is the cosine similarity: 1 when two lists point the same way, and 0 when they have nothing in common.\n\nThe last line compares a list with one ten times its size. Their direction is the same, so the answer is 1.',
              code: `import math

` + AI_VEC + `
` + AI_DOT + `
` + AI_COS + `
print(round(cosine(vec["cat"], vec["dog"]), 2))
print(round(cosine(vec["cat"], vec["lorry"]), 2))
print(round(cosine([1, 2], [10, 20]), 2))` },
            { t: 'choice', q: 'Two tokens have a cosine similarity close to 1. What does that say?',
              opts: ['Their embeddings point almost the same way', 'They’re spelt almost the same', 'One always follows the other', 'They have the same id'], a: 0,
              why: 'To the model they’re near neighbours, so what it has learned about one carries over to the other.' },
            { t: 'learn', h: 'Finding the nearest word',
              md: 'Compare one embedding with all the others, and keep the best score. That’s a search by meaning, not by spelling, and it’s how tools find documents about a question even when they share none of its words.',
              code: `import math

` + AI_VEC + `
` + AI_DOT + `
` + AI_COS + `
best = ""
best_score = -1
for word in vec:
    if word == "car":
        continue
    score = cosine(vec["car"], vec[word])
    print(word, round(score, 2))
    if score > best_score:
        best = word
        best_score = score

print("Nearest to car:", best)` },
            { t: 'blank', q: 'Divide by both lengths, to leave only the direction', code: `la = math.sqrt(dot(a, a))\nlb = math.sqrt(dot(b, b))\nreturn dot(a, b) / (la * ___)`, gaps: ['lb'],
              opts: ['lb', 'la', 'b', '2'],
              why: 'Each list is scaled by its own length. What’s left doesn’t depend on how big the numbers were.' },
            { t: 'code', q: 'Write `nearest(word)`. It returns the other word in `vec` whose embedding has the highest cosine similarity with this one. A word must never be its own nearest.',
              starter: `import math

` + AI_VEC2 + `
` + AI_DOT + `
` + AI_COS + `
def nearest(word):
    # the most similar other word
    return ""

print(nearest("tea"))
print(nearest("bus"))
print(nearest("juice"))
`,
              expect: 'coffee\ntrain\ntea',
              must: [[/[=(,<>]\s*cosine\s*\(|(return|if|and|or)\s+cosine\s*\(/, 'Compare the embeddings with `cosine(vec[word], vec[other])`.']],
              nudge: 'Go through every word, skip the word itself, and remember the best score so far and who earned it.',
              hint: 'In `nearest`: `best = ""` and `best_score = -1`. Then `for other in vec:`, skipping with `if other == word: continue`. Work out `score = cosine(vec[word], vec[other])`, and when `score > best_score` keep both. Finish with `return best`.',
              sol: `import math

` + AI_VEC2 + `
` + AI_DOT + `
` + AI_COS + `
def nearest(word):
    best = ""
    best_score = -1
    for other in vec:
        if other == word:
            continue
        score = cosine(vec[word], vec[other])
        if score > best_score:
            best = other
            best_score = score
    return best

print(nearest("tea"))
print(nearest("bus"))
print(nearest("juice"))` }
          ]
        },
        {
          id: 'a4l2', title: 'Scores into chances', blurb: 'Softmax, and the loss that goes with it',
          steps: [
            { t: 'learn', h: 'Any numbers in, chances out',
              md: 'A network ends by giving every token in its vocabulary a raw score. Scores can be negative, or huge, and they don’t add up to anything. Softmax turns them into chances: raise e to the power of each score, which makes them all positive, then divide by the total.',
              code: `import math

` + AI_SOFT + `
for p in softmax([2, 1, 0]):
    print(round(p, 2))` },
            { t: 'choice', q: 'What is always true of the numbers that softmax gives back?',
              opts: ['Each is between 0 and 1, and together they add up to 1', 'They’re the same as the scores that went in', 'The biggest one is always 1', 'They’re all whole numbers'], a: 0,
              why: 'That’s what makes them usable as chances: every token gets a share, and the shares make a whole.' },
            { t: 'learn', h: 'Bigger gaps, bolder guesses',
              md: 'What matters to softmax is the gap between scores. Double every score, and the favourite takes much more of the chance. Halve them, and the chances even out.\n\nThat’s temperature again, in its real form: a model divides its scores by the temperature just before softmax. Raising the counts to a power, as you did earlier, comes to the same thing.',
              code: `import math

` + AI_SOFT + `
def show(scores):
    out = []
    for p in softmax(scores):
        out.append(round(p, 2))
    print(out)

show([2, 1, 0])
show([4, 2, 0])
show([1, 0.5, 0])` },
            { t: 'choice', q: 'Every score is divided by a temperature of 2 before softmax. What happens to the chances?',
              opts: ['They become more even', 'The favourite takes more of the chance', 'Nothing changes', 'They stop adding up to 1'], a: 0,
              why: 'Dividing by 2 halves every gap between the scores, so the favourite’s lead shrinks.' },
            { t: 'learn', h: 'A loss for a guess',
              md: 'A language model’s loss asks one question: what chance did it give to the token that really came next? The loss is the negative log of that chance. Near certainty costs almost nothing. A chance close to 0 costs a great deal.\n\nSo the model is punished most for being confident about the wrong thing.',
              code: `import math

for p in [0.9, 0.5, 0.1, 0.01]:
    print(p, round(-math.log(p), 2))` },
            { t: 'choice', q: 'A model gave a chance of 0.01 to the token that really came next. What is its loss for that guess?',
              opts: ['Large, because it expected something else', 'Close to 0, because 0.01 is so small', 'Exactly 1, whatever the chance was', 'Negative, because the guess was wrong'], a: 0,
              why: 'The negative log of 0.01 is about 4.6. Had it given that token a chance of 0.9, the loss would have been about 0.1.' },
            { t: 'blank', q: 'Make every score positive, before sharing out the chance', code: `powers = []\nfor s in scores:\n    powers.append(math.___(s))`, gaps: ['exp'],
              opts: ['exp', 'log', 'sqrt', 'floor'],
              why: '`math.exp(s)` is e to the power s. It’s never negative, and a bigger score always gives a bigger result.' },
            { t: 'code', q: 'Write `softmax(scores)`. It returns a list of chances: e to the power of each score, divided by the total of them all. The lines underneath print the chances for three scores, rounded to 2 places.',
              starter: `import math

def softmax(scores):
    # e to the power of each score, shared out
    return scores

scores = [3, 1, 1]
out = []
for p in softmax(scores):
    out.append(round(p, 2))
print(out)
`,
              expect: '[0.79, 0.11, 0.11]',
              vary: { name: 'scores', cases: [['[0, 0]', '[0.5, 0.5]'], ['[1, 2, 3]', '[0.09, 0.24, 0.67]']] },
              must: [[/math\.exp\s*\(|math\.e\s*\*\*/, 'Raise e to the power of each score with `math.exp(s)`.']],
              nudge: 'Two passes: one to work out e to the power of every score, and one to divide each of those by their total.',
              hint: 'In `softmax`: `powers = []`, then `for s in scores:` with `powers.append(math.exp(s))`. Then `total = sum(powers)` and `out = []`, then `for p in powers:` with `out.append(p / total)`, and `return out`.',
              sol: `import math

` + AI_SOFT + `
scores = [3, 1, 1]
out = []
for p in softmax(scores):
    out.append(round(p, 2))
print(out)` }
          ]
        },
        {
          id: 'a4l3', title: 'Build: a model that learns', blurb: 'Three stages: pairs, training, and names nobody wrote', build: true,
          steps: [
            { t: 'learn', h: 'From counting to learning',
              md: 'Your first model filled its table by counting. This one starts with a table of scores, all zero, and learns them by gradient descent, the way real models learn theirs. Its tokens are single letters, its training text is eight short names, and a full stop marks where a name starts and ends.\n\nThe update rule is short. After each guess, raise the score of the letter that really came next, and lower the others, each in proportion to the chance it was given. It’s built in three stages, and your code carries over from each stage to the next.' },
            { t: 'code', q: 'Stage 1. Make the training pairs. For each name, put a full stop at both ends. Then, for every letter and the one after it, add a pair of their ids to `pairs`: `(vocab.index(a), vocab.index(b))`. Print how many pairs there are, and the first three.',
              starter: AI_M0,
              expect: '40\n[(0, 3), (3, 2), (2, 4)]',
              must: [[/zip\s*\(|range\s*\(/, 'Go through each name’s letters in pairs, with `for a, b in zip(text, text[1:]):`.']],
              nudge: 'It’s the pairs from Unit 1, a letter at a time, with one extra step: each letter is swapped for its place in `vocab`.',
              hint: '`for name in names:`, then `text = "." + name + "."`, then `for a, b in zip(text, text[1:]):` with `pairs.append((vocab.index(a), vocab.index(b)))` inside. After the loops: `print(len(pairs))` and `print(pairs[:3])`.',
              sol: AI_M1 },
            { t: 'code', carry: true, q: 'Stage 2. Train it. The training loop is written, apart from the update. For each of the five letters `j`, the target is 1 if `j` is the letter that really came next, `b`, and 0 if it isn’t. Lower `scores[a][j]` by the rate times the gap between the chance it was given and its target.',
              starter: AI_M1 + AI_M_TRAIN(`        # update the five scores in row a
`),
              expect: '40\n[(0, 3), (3, 2), (2, 4)]\n1 1.59\n10 1.31\n30 1.29',
              nudge: 'The right letter was given too little chance, so its score should rise. Every other letter was given too much, so its score should fall. One line does both.',
              hint: 'Where the comment is, in line with it: `for j in range(5):`, and inside that `target = 1 if j == b else 0` and `scores[a][j] -= rate * (chances[j] - target)`.',
              sol: AI_M2 },
            { t: 'code', carry: true, q: 'Stage 3. Make it invent names. Set the seed to 10. Then, five times: start at the full stop, which is id 0, and keep picking the next id with `pick(softmax(scores[at]))`. Stop when it picks the full stop again, or once the name is longer than 8 letters. Otherwise add that letter to the name. Print each name.',
              starter: AI_M2 + `\n`,
              expect: '40\n[(0, 3), (3, 2), (2, 4)]\n1 1.59\n10 1.31\n30 1.29\nima\nnin\nimann\nnaman\nmi',
              must: [[/random\.seed\s*\(\s*10\s*\)/, 'Set the seed first, with `random.seed(10)`.'], [/pick\s*\(\s*softmax\s*\(/, 'Choose each next letter with `pick(softmax(scores[at]))`.']],
              nudge: 'It’s the writing loop from your text generator. The row is now a row of scores, which softmax turns into chances just before the pick.',
              hint: '`random.seed(10)`, then `for n in range(5):`. Inside: `word = ""` and `at = 0`, then `while True:` with `at = pick(softmax(scores[at]))`, then `if at == 0 or len(word) > 8: break`, then `word += vocab[at]`. After the `while`, still inside the `for`: `print(word)`.',
              sol: AI_M3,
              why: 'That completes Level 1. The loss fell as the table learned, and the model now writes names that were never in its training text. Tokens, chances, a loss, and gradient descent: a large language model is those four ideas, with a far bigger network in the middle.' }
          ]
        }
      ]
    }
  ]
};
