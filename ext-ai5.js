/* AI from scratch, Level 5, Expert (units a17 to a20): smaller models (fewer bits, pruning), teaching a small model (soft labels
   and distillation), faster answers (the KV cache, beam search, speculative decoding), and changing a model cheaply (low-rank
   adapters, as LoRA does). The same rules as Levels 2 to 4: plain Python, exact outputs, nothing random, no rounding of a value that
   sits exactly on a half, and no line of code over 46 characters. Check with: python3 check-py.py ai */
var AI5_QUANT = `def quantise(ws, bits):
    top = 2 ** (bits - 1) - 1
    scale = max([abs(w) for w in ws]) / top
    return [round(w / scale) * scale
            for w in ws]
`;
var AI5_WS = `ws = [0.823, -0.317, 0.051, -1.27, 0.446]
`;
var AI5_NEURON = `weights = [0.91, -0.02, 0.48, 0.01,
           -0.73, 0.03]
x = [1.0, 0.5, 1.0, 2.0, -0.5, -1.0]

def out(ws):
    total = 0
    for w, v in zip(ws, x):
        total += w * v
    return round(total, 3)
`;
var AI5_PRUNE = `def prune(ws, keep):
    sizes = [abs(w) for w in ws]
    sizes.sort(reverse=True)
    cut = sizes[keep - 1]
    return [w if abs(w) >= cut else 0
            for w in ws]
`;
var AI5_CLS = AI5_QUANT + `
` + AI5_PRUNE + `
weights = [1.31, -0.42, 0.87, -0.06]
data = [
    ([1, 2, 0, 1], 1),
    ([0, 3, 1, 0], 0),
    ([1, 1, -1, 2], 0),
    ([0, 1, 1, 5], 1),
    ([2, 5, -1, 0], 0),
    ([1, 0, 1, 9], 1),
]

def predict(ws, x):
    total = 0
    for w, v in zip(ws, x):
        total += w * v
    return 1 if total > 0 else 0
`;
var AI5_CLS1 = AI5_CLS + `
def right(ws):
    n = 0
    for x, label in data:
        if predict(ws, x) == label:
            n += 1
    return n

print(right(weights), "of", len(data))
`;
var AI5_CLS2 = AI5_CLS1 + `
for bits in [8, 4, 2]:
    small = quantise(weights, bits)
    n = right(small)
    print(bits, "bits:", n, "right")
`;
var AI5_CLS3 = AI5_CLS2 + `
for keep in [3, 2]:
    cut = prune(weights, keep)
    n = right(cut)
    print("keep", keep, ":", n, "right")
`;
var AI5_SOFT = `import math

def softmax(xs):
    top = max(xs)
    es = [math.exp(x - top) for x in xs]
    total = sum(es)
    return [e / total for e in es]
`;
var AI5_CROSS = `def cross(p, q):
    total = 0
    for a, b in zip(p, q):
        total -= a * math.log(b)
    return round(total, 3)
`;
var AI5_STEP = `def step(scores, teacher, rate):
    q = softmax(scores)
    new = []
    for s, p, c in zip(scores, teacher, q):
        new.append(s - rate * (c - p))
    return new
`;
var AI5_DIS0 = AI5_SOFT + `
` + AI5_CROSS + `
teach = [
    [0.7, 0.2, 0.1],
    [0.1, 0.5, 0.4],
    [0.3, 0.3, 0.4],
]
`;
var AI5_HARD = `def hard(p):
    top = p.index(max(p))
    return [1 if i == top else 0
            for i in range(len(p))]
`;
var AI5_DIS1 = AI5_DIS0 + `
` + AI5_HARD + `
for p in teach:
    print(hard(p))
`;
var AI5_TRAIN = `def train(targets, steps):
    out = []
    for p in targets:
        s = [0.0] * len(p)
        for _ in range(steps):
            q = softmax(s)
            s = [a - 0.5 * (c - b)
                 for a, b, c in zip(s, p, q)]
        out.append(softmax(s))
    return out
`;
var AI5_DIS2 = AI5_DIS1 + `
` + AI5_TRAIN + `
labels = [hard(p) for p in teach]
hs = train(labels, 20)
print([round(c, 2) for c in hs[0]])
`;
var AI5_DIS3 = AI5_DIS2 + `
ss = train(teach, 20)
print([round(c, 2) for c in ss[0]])

def total_cross(students):
    pairs = zip(teach, students)
    return round(sum([cross(p, q)
                      for p, q in pairs]), 2)

print("hard", total_cross(hs))
print("soft", total_cross(ss))
`;
var AI5_TABLE = `table = {
    "": {"the": 0.5, "a": 0.4, "one": 0.1},
    "the": {"dog": 0.3, "cat": 0.3,
            "end": 0.4},
    "a": {"cat": 0.9, "dog": 0.1},
    "one": {"cat": 0.5, "dog": 0.5},
}
`;
var AI5_BIG = `big = {"<s>": "the", "the": "cat",
       "cat": "sat", "sat": "on", "on": "a",
       "a": "mat", "mat": "."}
small = {"<s>": "the", "the": "cat",
         "cat": "sat", "sat": "on",
         "on": "the", "a": "mat",
         "mat": "."}
`;
var AI5_SPEC1 = AI5_BIG + `
def plain():
    words, passes = ["<s>"], 0
    while words[-1] != ".":
        words.append(big[words[-1]])
        passes += 1
    return " ".join(words[1:]), passes

print(plain())
`;
var AI5_SPEC2 = AI5_SPEC1 + `
def draft(word, k):
    out = []
    for _ in range(k):
        if word == ".":
            break
        word = small[word]
        out.append(word)
    return out

print(draft("<s>", 3))
print(draft("on", 3))
`;
var AI5_SPEC3 = AI5_SPEC2 + `
def speculative(k):
    words, passes = ["<s>"], 0
    while words[-1] != ".":
        guess = draft(words[-1], k)
        passes += 1
        for g in guess:
            if g != big[words[-1]]:
                break
            words.append(g)
            if g == ".":
                break
        if words[-1] != ".":
            words.append(big[words[-1]])
    return " ".join(words[1:]), passes

for k in [1, 3, 5]:
    print(k, speculative(k))
`;
var AI5_MATMUL = `def matmul(a, b):
    out = []
    for row in a:
        new = []
        for j in range(len(b[0])):
            total = 0
            for i in range(len(row)):
                total += row[i] * b[i][j]
            new.append(total)
        out.append(new)
    return out
`;
var AI5_ADAPT = `w = 2.0
a, b = 0.5, 0.0

def out(x):
    return (w + a * b) * x

data = [(1, 3), (2, 6), (3, 9)]

def loss():
    return sum([(out(x) - y) ** 2
                for x, y in data])
`;
var AI5_JOB = `W = [[1, 0], [0, 1]]
data = [([1, 0], [1, 0]), ([0, 1], [1, 1]),
        ([1, 1], [2, 1]), ([2, 1], [3, 1])]
`;
var AI5_JOB1 = AI5_JOB + `
def base(x):
    return [W[0][0] * x[0] + W[0][1] * x[1],
            W[1][0] * x[0] + W[1][1] * x[1]]

def loss(f):
    total = 0
    for x, y in data:
        o = f(x)
        total += (o[0] - y[0]) ** 2
        total += (o[1] - y[1]) ** 2
    return round(total, 4)

print("base", loss(base))
`;
var AI5_JOB2 = AI5_JOB1 + `
av = [0.5, 0.5]
bv = [0.0, 0.0]

def tuned(x):
    o = base(x)
    s = bv[0] * x[0] + bv[1] * x[1]
    return [o[0] + av[0] * s,
            o[1] + av[1] * s]

def train(steps, rate):
    for _ in range(steps):
        ga, gb = [0, 0], [0, 0]
        for x, y in data:
            o = tuned(x)
            s = bv[0] * x[0] + bv[1] * x[1]
            for i in range(2):
                e = 2 * (o[i] - y[i])
                ga[i] += e * s
                for j in range(2):
                    gb[j] += e * av[i] * x[j]
        for i in range(2):
            av[i] -= rate * ga[i]
            bv[i] -= rate * gb[i]

print("before", loss(tuned))
train(200, 0.02)
print("after", loss(tuned))
`;
var AI5_JOB3 = AI5_JOB2 + `
print(base([2, 1]))
print([round(v, 2) for v in tuned([2, 1])])
print(W)
`;

COURSE_AI.units.push(
  {
    id: 'a17', title: 'Smaller models',
    lessons: [
      {
        id: 'a17l1', title: 'Fewer bits', blurb: 'Storing each weight in a byte, or half of one',
        steps: [
          { t: 'learn', h: 'Where the size goes',
            md: 'A model is mostly its weights: billions of numbers, each usually stored in 16 or 32 bits. A model with 8 billion weights at 16 bits each needs 16 GB. Store each weight in 8 bits, and it needs 8 GB. In 4 bits, 4 GB, which fits on an ordinary graphics card.',
            code: `weights = 8000000000
for bits in [32, 16, 8, 4]:
    gb = weights * bits / 8 / 1000000000
    print(bits, "bits:", gb, "GB")` },
          { t: 'learn', h: 'Rounding to a grid',
            md: 'To store weights in 8 bits, pick a scale that puts the biggest weight at 127, divide every weight by it, and keep the nearest whole numbers. To use them, multiply back by the scale. Each weight comes back close to what it was, but not always exactly.',
            code: AI5_WS + `
scale = max([abs(w) for w in ws]) / 127
q = [round(w / scale) for w in ws]
print(q)
print([round(n * scale, 3) for n in q])` },
          { t: 'choice', q: 'A weight of 0.4 is stored in 8 bits with a scale of 0.01. What is kept?',
            opts: ['The whole number 40', 'The number 0.4, as it is', 'The number 0.004', 'The whole number 127'], a: 0,
            why: '0.4 divided by 0.01 is 40, and a whole number up to 127 fits in 8 bits. Multiplying by 0.01 again gives 0.4 back.' },
          { t: 'learn', h: 'Fewer bits, bigger steps',
            md: 'With 4 bits, only the whole numbers from -7 to 7 are left, so the steps between values are much bigger, and weights land further from where they were. With 2 bits, only -1, 0 and 1 are left, and most of the detail has gone.',
            code: AI5_QUANT + `
def worst(ws, bits):
    back = quantise(ws, bits)
    errs = [abs(a - b)
            for a, b in zip(ws, back)]
    return round(max(errs), 3)

` + AI5_WS + `for bits in [8, 4, 2]:
    e = worst(ws, bits)
    print(bits, "bits, worst:", e)` },
          { t: 'choice', q: 'Going from 8 bits to 4 bits, what happens?',
            opts: ['Half the size, and weights land further off', 'Half the size, and every weight is kept exactly', 'The same size, and the errors get smaller', 'Twice the size, and the errors get smaller'], a: 0,
            why: 'Fewer bits means fewer whole numbers to round to, so each step is wider. The art is in losing as little as possible, which is why real 4-bit methods use a scale for each small group of weights.' },
          { t: 'code', q: 'Write the body of `quantise(ws, bits)`. The biggest whole number is `2 ** (bits - 1) - 1`, the scale is the biggest size of weight divided by it, and each weight becomes `round(w / scale) * scale`.',
            starter: `def quantise(ws, bits):
    return ws

` + AI5_WS + `small = quantise(ws, 4)
print([round(w, 3) for w in small])`,
            expect: '[0.907, -0.363, 0.0, -1.27, 0.363]',
            vary: { name: 'ws', cases: [['[0.3, -0.9, 0.6]', '[0.257, -0.9, 0.643]']] },
            must: [[/2\s*\*\*\s*\(\s*bits\s*-\s*1\s*\)\s*-\s*1/, 'The biggest whole number is `2 ** (bits - 1) - 1`.'], [/round\s*\(\s*w\s*\/\s*scale\s*\)/, 'Round each weight with `round(w / scale)`.']],
            nudge: 'Three lines: the top number, the scale, and a list of rounded weights times the scale.',
            hint: '`top = 2 ** (bits - 1) - 1`, then `scale = max([abs(w) for w in ws]) / top`, then `return [round(w / scale) * scale for w in ws]`.',
            sol: AI5_QUANT + `
` + AI5_WS + `small = quantise(ws, 4)
print([round(w, 3) for w in small])` }
        ]
      },
      {
        id: 'a17l2', title: 'Pruning', blurb: 'Dropping the weights that matter least',
        steps: [
          { t: 'learn', h: 'Most weights are small',
            md: 'In a trained model, many weights sit close to nought, and barely change the answer. Pruning sets the smallest ones to exactly nought, so they can be skipped, or left out of the file altogether. Here are one neuron’s weights, and its output for an input.',
            code: AI5_NEURON + `
print(out(weights))` },
          { t: 'learn', h: 'Cut the smallest',
            md: 'Sort the sizes of the weights, biggest first, and find the size of the last one to keep. Every weight smaller than that becomes nought. Keeping the biggest three out of six, the output hardly moves, and half the multiplications are gone.',
            code: AI5_NEURON + `
` + AI5_PRUNE + `
print(prune(weights, 3))
print(out(prune(weights, 3)))` },
          { t: 'choice', q: 'Why prune the smallest weights, rather than any weights at random?',
            opts: ['They change the answer least, so less is lost', 'They take up the most memory in the file', 'They were the last ones to be trained', 'Small weights make the model run slowly'], a: 0,
            why: 'Every weight is stored at the same size, so the saving is the same whichever you drop. Dropping the smallest loses the least.' },
          { t: 'learn', h: 'Too far',
            md: 'Prune too hard, and the output drifts. Keeping two weights, or one, loses most of what the neuron did. Real pruning is often followed by a little more training, so the weights that are left can make up for the ones that went.',
            code: AI5_NEURON + `
` + AI5_PRUNE + `
for keep in [6, 4, 3, 2, 1]:
    print(keep, out(prune(weights, keep)))` },
          { t: 'code', q: 'Write the body of `prune(ws, keep)`: list the sizes, sort them biggest first, take the size at position `keep - 1` as the cut-off, and set every weight smaller than it to nought.',
            starter: `def prune(ws, keep):
    return ws

print(prune([0.5, -0.1, 0.9, 0.05], 2))
print(prune([-2, 1, 0.5], 1))`,
            expect: '[0.5, 0, 0.9, 0]\n[-2, 0, 0]',
            must: [[/abs\s*\(/, 'Compare sizes with `abs`, so a big negative weight is kept.'], [/sort\s*\(|sorted\s*\(/, 'Sort the sizes to find the cut-off.']],
            nudge: 'With the sizes sorted biggest first, `sizes[keep - 1]` is the smallest one you keep.',
            hint: '`sizes = [abs(w) for w in ws]`, `sizes.sort(reverse=True)`, `cut = sizes[keep - 1]`, then `return [w if abs(w) >= cut else 0 for w in ws]`.',
            sol: AI5_PRUNE + `
print(prune([0.5, -0.1, 0.9, 0.05], 2))
print(prune([-2, 1, 0.5], 1))` }
        ]
      },
      {
        id: 'a17l3', title: 'Build: a smaller classifier', blurb: 'Three stages: a score, fewer bits, then pruning', build: true,
        steps: [
          { t: 'learn', h: 'How small can it go?',
            md: 'Here is a tiny classifier: four weights, and six examples it gets right. This build shrinks it two ways, and counts what it still gets right, which is the only honest way to know what shrinking cost.\n\n`quantise`, `prune` and `predict` are given. It’s built in three stages, and your code carries over.',
            code: AI5_CLS + `
for x, label in data:
    print(predict(weights, x), label)` },
          { t: 'code', q: 'Stage 1. Write `right(ws)`, which counts how many examples in `data` the weights get right. Print the count for the full weights, as `6 of 6`.',
            starter: AI5_CLS,
            expect: '6 of 6',
            must: [[/def\s+right\s*\(\s*ws\s*\)/, 'Write `def right(ws):`.'], [/predict\s*\(\s*ws\s*,/, 'Use `predict(ws, x)` for each example.']],
            nudge: 'Loop over `(x, label)` pairs, and count the ones where the prediction matches the label.',
            hint: '`n = 0`, then `for x, label in data:` with `if predict(ws, x) == label: n += 1`. Then `print(right(weights), "of", len(data))`.',
            sol: AI5_CLS1 },
          { t: 'code', carry: true, q: 'Stage 2. For 8, 4 and 2 bits, quantise the weights and print how many examples each version gets right, as `8 bits: 6 right`.',
            starter: AI5_CLS1,
            expect: '6 of 6\n8 bits: 6 right\n4 bits: 6 right\n2 bits: 4 right',
            must: [[/for\s+bits\s+in\s+\[\s*8\s*,\s*4\s*,\s*2\s*\]/, 'Loop over `[8, 4, 2]`.'], [/quantise\s*\(\s*weights\s*,\s*bits\s*\)/, 'Quantise with `quantise(weights, bits)`.']],
            nudge: 'Quantise, then count with `right`, inside one loop.',
            hint: '`for bits in [8, 4, 2]:` with `small = quantise(weights, bits)`, `n = right(small)` and `print(bits, "bits:", n, "right")`.',
            sol: AI5_CLS2 },
          { t: 'code', carry: true, q: 'Stage 3. Now prune instead: keep the biggest 3 weights, then the biggest 2, and print how many each gets right, as `keep 3 : 5 right`.',
            starter: AI5_CLS2,
            expect: '6 of 6\n8 bits: 6 right\n4 bits: 6 right\n2 bits: 4 right\nkeep 3 : 5 right\nkeep 2 : 3 right',
            must: [[/prune\s*\(\s*weights\s*,\s*keep\s*\)/, 'Prune with `prune(weights, keep)`.']],
            nudge: 'The same loop as stage 2, over `[3, 2]`, with `prune`.',
            hint: '`for keep in [3, 2]:` with `cut = prune(weights, keep)`, `n = right(cut)` and `print("keep", keep, ":", n, "right")`.',
            sol: AI5_CLS3,
            why: 'At 4 bits the model is an eighth of its 32-bit size, and loses nothing here. Dropping even the smallest weight, -0.06, cost one answer, because that example was close to the line. Always measure after shrinking.' }
        ]
      }
    ]
  },
  {
    id: 'a18', title: 'Teaching a small model',
    lessons: [
      {
        id: 'a18l1', title: 'Soft answers', blurb: 'What a teacher knows beyond its top answer',
        steps: [
          { t: 'learn', h: 'More than one right-ish answer',
            md: 'A trained model gives a chance to every possible next word. After “the cat sat on the”, it might give mat 0.6, sofa 0.3, chair 0.09 and moon 0.01. The small chances are knowledge too: a sofa is a sensible place for a cat, and the moon isn’t.',
            code: `words = ["mat", "sofa", "chair", "moon"]
teacher = [0.6, 0.3, 0.09, 0.01]

for w, p in zip(words, teacher):
    print(w, p)` },
          { t: 'learn', h: 'Hard labels throw it away',
            md: 'Training data usually has one right answer: mat, and nothing else. Those are hard labels. A big model’s whole list of chances, its soft labels, also says that sofa was nearly right and moon was nonsense. Training a small model to copy a big one’s soft labels is called distillation.',
            code: `teacher = [0.6, 0.3, 0.09, 0.01]
hard = [1, 0, 0, 0]
print("soft:", teacher)
print("hard:", hard)` },
          { t: 'learn', h: 'Softer still',
            md: 'A confident teacher’s small chances are tiny, and hard to learn from. Dividing its scores by a temperature above 1 before softmax spreads the chances out, so the smaller ones can be seen. You met temperature in Level 1, for writing. Here it’s for teaching.',
            code: AI5_SOFT + `
scores = [4.0, 3.2, 2.0, 0.1]
for t in [1, 3]:
    ps = softmax([s / t for s in scores])
    print(t, [round(p, 2) for p in ps])` },
          { t: 'choice', q: 'Why can a student learn more from soft labels than from one right answer?',
            opts: ['They say which wrong answers were nearly right', 'They are always more accurate than labels', 'They make the student model much bigger', 'They let training skip the loss entirely'], a: 0,
            why: 'A hard label says only “mat”. Soft labels also rank the rest, and that ranking is knowledge the teacher took a long time to learn.' },
          { t: 'code', q: 'Write `soften(scores, t)`, which divides every score by `t`, then applies `softmax`. Print the teacher’s chances at a temperature of 1, and of 4, each rounded to 2 places.',
            starter: AI5_SOFT + `
scores = [4.0, 3.2, 2.0, 0.1]`,
            expect: '[0.62, 0.28, 0.08, 0.01]\n[0.36, 0.29, 0.22, 0.13]',
            must: [[/def\s+soften\s*\(\s*scores\s*,\s*t\s*\)/, 'Write `def soften(scores, t):`.'], [/softmax\s*\(/, 'Finish with `softmax`.']],
            nudge: 'A list of every score divided by `t`, handed to `softmax`.',
            hint: '`return softmax([s / t for s in scores])`. Then `for t in [1, 4]:`, with `ps = soften(scores, t)` and `print([round(p, 2) for p in ps])`.',
            sol: AI5_SOFT + `
def soften(scores, t):
    return softmax([s / t for s in scores])

scores = [4.0, 3.2, 2.0, 0.1]
for t in [1, 4]:
    ps = soften(scores, t)
    print([round(p, 2) for p in ps])` }
        ]
      },
      {
        id: 'a18l2', title: 'Learning from a teacher', blurb: 'A student that matches the teacher’s chances',
        steps: [
          { t: 'learn', h: 'How far apart?',
            md: 'Cross-entropy measures how well the student’s chances match the teacher’s: for each word, the teacher’s chance times minus the log of the student’s, added up. It’s lowest when the student matches the teacher exactly, and highest when the student is sure of the wrong thing.',
            code: AI5_SOFT + `
` + AI5_CROSS + `
teacher = [0.6, 0.3, 0.09, 0.01]
even = [0.25, 0.25, 0.25, 0.25]
sure = [0.97, 0.01, 0.01, 0.01]
print(cross(teacher, even))
print(cross(teacher, teacher))
print(cross(teacher, sure))` },
          { t: 'learn', h: 'A neat slope',
            md: 'When the student turns scores into chances with softmax, the slope of the cross-entropy for each score is simply the student’s chance minus the teacher’s. So a step nudges a score up when the student gives that word too little, and down when it gives too much.',
            code: AI5_SOFT + `
teacher = [0.6, 0.3, 0.09, 0.01]
scores = [0.0, 0.0, 0.0, 0.0]
q = softmax(scores)
slope = [c - p for p, c in zip(teacher, q)]
print([round(s, 2) for s in slope])` },
          { t: 'learn', h: 'Step after step',
            md: 'Step downhill again and again, and the cross-entropy falls. It can’t fall below 0.93, the teacher’s own, which is where the student matches it.',
            code: AI5_SOFT + `
` + AI5_CROSS + `
` + AI5_STEP + `
teacher = [0.6, 0.3, 0.09, 0.01]
scores = [0.0, 0.0, 0.0, 0.0]
for i in range(1, 61):
    scores = step(scores, teacher, 1.0)
    if i in [1, 10, 60]:
        q = softmax(scores)
        print(i, cross(teacher, q))` },
          { t: 'choice', q: 'The student gives sofa a chance of 0.1, and the teacher 0.3. Which way does the step move the student’s score for sofa?',
            opts: ['Up, as the student’s chance is too low', 'Down, as 0.1 is smaller than 0.3', 'Neither way: only the top word moves', 'Down, so sofa stops competing with mat'], a: 0,
            why: 'The slope is 0.1 minus 0.3, which is -0.2. Stepping downhill subtracts the slope, so the score goes up, and sofa’s chance with it.' },
          { t: 'code', q: 'Write the body of `step(scores, teacher, rate)`: work out the student’s chances with `softmax`, then move each score by `rate` times student minus teacher, downhill. Train for 100 steps at a rate of 1.0, and print the student’s chances, rounded to 2 places.',
            starter: AI5_SOFT + `
def step(scores, teacher, rate):
    return scores

teacher = [0.6, 0.3, 0.09, 0.01]
scores = [0.0, 0.0, 0.0, 0.0]
for _ in range(100):
    scores = step(scores, teacher, 1.0)
q = softmax(scores)
print([round(c, 2) for c in q])`,
            expect: '[0.6, 0.3, 0.09, 0.01]',
            vary: { name: 'teacher', cases: [['[0.5, 0.3, 0.2]', '[0.5, 0.3, 0.2]']] },
            must: [[/softmax\s*\(\s*scores\s*\)/, 'Work out the chances with `softmax(scores)`.']],
            nudge: 'For each score, subtract `rate * (c - p)`, where `c` is the student’s chance and `p` the teacher’s.',
            hint: '`q = softmax(scores)`, `new = []`, then `for s, p, c in zip(scores, teacher, q): new.append(s - rate * (c - p))`, and `return new`.',
            sol: AI5_SOFT + `
` + AI5_STEP + `
teacher = [0.6, 0.3, 0.09, 0.01]
scores = [0.0, 0.0, 0.0, 0.0]
for _ in range(100):
    scores = step(scores, teacher, 1.0)
q = softmax(scores)
print([round(c, 2) for c in q])` }
        ]
      },
      {
        id: 'a18l3', title: 'Build: soft labels or hard?', blurb: 'Three stages: hard labels, a student, and a race', build: true,
        steps: [
          { t: 'learn', h: 'Two ways to teach',
            md: 'A teacher has given its chances for three questions, each with three answers. This build trains a student two ways, on the teacher’s top answers alone and on its full chances, and measures which student ends up closer to the teacher.\n\n`softmax` and `cross` are given. Three stages, and your code carries over.',
            code: AI5_DIS0 + `
for p in teach:
    print(p)` },
          { t: 'code', q: 'Stage 1. Write `hard(p)`, which gives 1 for the teacher’s top answer and 0 for the others. Print the hard labels for each row of `teach`.',
            starter: AI5_DIS0,
            expect: '[1, 0, 0]\n[0, 1, 0]\n[0, 0, 1]',
            must: [[/def\s+hard\s*\(\s*p\s*\)/, 'Write `def hard(p):`.'], [/max\s*\(\s*p\s*\)/, 'Find the top chance with `max(p)`.']],
            nudge: '`p.index(max(p))` is the position of the top answer.',
            hint: '`top = p.index(max(p))`, then `return [1 if i == top else 0 for i in range(len(p))]`.',
            sol: AI5_DIS1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `train(targets, steps)`. For each target, start a student’s scores at nought, step them `steps` times towards it at a rate of 0.5, as in the last lesson, and keep its chances. Train on the hard labels for 20 steps, and print the first student’s chances, rounded to 2 places.',
            starter: AI5_DIS1,
            expect: '[1, 0, 0]\n[0, 1, 0]\n[0, 0, 1]\n[0.93, 0.04, 0.04]',
            must: [[/def\s+train\s*\(\s*targets\s*,\s*steps\s*\)/, 'Write `def train(targets, steps):`.'], [/0\.5\s*\*/, 'Step at a rate of 0.5.']],
            nudge: 'An outer loop over the targets, and inside it, a loop of steps.',
            hint: 'For each `p`: `s = [0.0] * len(p)`, then `steps` times, `q = softmax(s)` and `s = [a - 0.5 * (c - b) for a, b, c in zip(s, p, q)]`. Keep `softmax(s)` in a list, and return it.',
            sol: AI5_DIS2 },
          { t: 'code', carry: true, q: 'Stage 3. Train another student on the teacher’s soft labels, for 20 steps, and print its first chances. Then print the total cross-entropy against the teacher for each student, as `hard 4.79` and `soft 2.84`.',
            starter: AI5_DIS2,
            expect: '[1, 0, 0]\n[0, 1, 0]\n[0, 0, 1]\n[0.93, 0.04, 0.04]\n[0.69, 0.19, 0.12]\nhard 4.79\nsoft 2.84',
            must: [[/train\s*\(\s*teach\s*,\s*20\s*\)/, 'Train on the soft labels with `train(teach, 20)`.'], [/cross\s*\(/, 'Measure each student with `cross`.']],
            nudge: 'Add up `cross(p, q)` over the teacher’s rows and the student’s rows together.',
            hint: '`ss = train(teach, 20)`. Then a function that adds `cross(p, q)` for each `p, q` in `zip(teach, students)`, rounded to 2 places, printed for `hs` and for `ss`.',
            sol: AI5_DIS3,
            why: 'The hard-label student is sure of answers the teacher wasn’t sure of, and on the third question it learned nothing about how close the first two were. The soft-label student is far closer. Small models trained like this are how big models’ skills reach phones.' }
        ]
      }
    ]
  },
  {
    id: 'a19', title: 'Faster answers',
    lessons: [
      {
        id: 'a19l1', title: 'Work not done twice', blurb: 'Keeping keys and values, instead of working them out again',
        steps: [
          { t: 'learn', h: 'One token at a time',
            md: 'A model writes a token, adds it to the input, and runs again for the next one. In attention, each new token is compared with the key of every token before it. Worked out from scratch on every run, the keys for a long reply add up fast.',
            code: `def without_cache(n):
    work = 0
    for length in range(1, n + 1):
        work += length
    return work

for n in [4, 8, 100]:
    print(n, "tokens:", without_cache(n))` },
          { t: 'learn', h: 'Keep them',
            md: 'A token’s key and value never change once they’re worked out, because attention only looks backwards. So keep them. Then each new token needs only its own, and 100 tokens need 100 keys, not 5,050. This store is the KV cache, and chat models built on transformers use one.',
            code: `def without_cache(n):
    work = 0
    for length in range(1, n + 1):
        work += length
    return work

for n in [4, 8, 100]:
    print(n, without_cache(n), "or", n)` },
          { t: 'learn', h: 'The price is memory',
            md: 'The cache has to live somewhere. Each layer keeps a key and a value for every token, each a list of numbers, each number in 2 bytes. For a model of this shape, a long conversation’s cache needs gigabytes, which is part of why long contexts need so much graphics memory.',
            code: `tokens = 8000
layers = 32
size = 4096
per_token = layers * 2 * size * 2
print(per_token, "bytes a token")
total = tokens * per_token
print(round(total / 1e9, 2), "GB")` },
          { t: 'choice', q: 'Why can the keys of earlier tokens be kept and used again?',
            opts: ['A token’s key never changes once worked out', 'Keys are needed only for the first token', 'The model forgets earlier tokens as it goes', 'Each new token replaces the keys before it'], a: 0,
            why: 'Attention only looks backwards, so nothing later can change an earlier token’s key or value. Working them out again would give the same numbers.' },
          { t: 'code', q: 'Write the body of `step(x)`: put the key of the new token `x` in `cache`, once, then return its dot product with every key in the cache. Three tokens arrive; print the scores for each, then how many keys were worked out.',
            starter: `cache = []
count = 0

def key_of(x):
    global count
    count += 1
    return [v * 2 for v in x]

def step(x):
    return []

for x in [[1, 0], [0, 1], [1, 1]]:
    print(step(x))
print(count, "keys worked out")`,
            expect: '[2]\n[0, 2]\n[2, 2, 4]\n3 keys worked out',
            must: [[/cache\.append\s*\(\s*key_of\s*\(\s*x\s*\)\s*\)/, 'Add the new key with `cache.append(key_of(x))`.']],
            nudge: 'One new key goes in. Then a dot product with each key in the cache, old and new.',
            hint: '`cache.append(key_of(x))`, `scores = []`, then for each `k` in `cache`, add up `a * b` for `a, b` in `zip(x, k)` and append it. Return `scores`.',
            sol: `cache = []
count = 0

def key_of(x):
    global count
    count += 1
    return [v * 2 for v in x]

def step(x):
    cache.append(key_of(x))
    scores = []
    for k in cache:
        total = 0
        for a, b in zip(x, k):
            total += a * b
        scores.append(total)
    return scores

for x in [[1, 0], [0, 1], [1, 1]]:
    print(step(x))
print(count, "keys worked out")` }
        ]
      },
      {
        id: 'a19l2', title: 'The best sentence', blurb: 'Greedy choices, and a beam that looks further',
        steps: [
          { t: 'learn', h: 'Greedy isn’t always best',
            md: 'Greedy decoding takes the likeliest word every time. But the likeliest first word can lead to weak choices after it. Here “the” is likelier than “a”, but what comes after “the” is uncertain, while “a” is nearly always followed by “cat”.',
            code: AI5_TABLE + `
def greedy():
    word, chance, out = "", 1.0, []
    for _ in range(2):
        options = table[word]
        best = ""
        for w in options:
            if best == "":
                best = w
            elif options[w] > options[best]:
                best = w
        chance *= options[best]
        out.append(best)
        word = best
    return out, round(chance, 2)

print(greedy())` },
          { t: 'learn', h: 'Beam search',
            md: 'Beam search keeps the best few part-sentences at each step, not just one, and only drops a path once better ones overtake it. With a beam of 1 it’s greedy. With a beam of 2 it finds “a cat”, at 0.36 against 0.2.',
            code: AI5_TABLE + `
def by_chance(item):
    return item[1]

def beam(k):
    paths = [([], 1.0)]
    for _ in range(2):
        grown = []
        for words, chance in paths:
            last = words[-1] if words else ""
            for w in table[last]:
                c = chance * table[last][w]
                grown.append((words + [w], c))
        grown.sort(key=by_chance,
                   reverse=True)
        paths = grown[:k]
    return paths[0][0], round(paths[0][1], 2)

print(beam(1))
print(beam(2))` },
          { t: 'choice', q: 'Why can greedy decoding miss the likeliest sentence?',
            opts: ['The best first word can lead to weak words after it', 'It always picks the least likely word each time', 'It looks at every sentence there is, and gets lost', 'It ignores the chances, and picks at random'], a: 0,
            why: 'A sentence’s chance is all its words’ chances multiplied. Greedy only ever looks one word ahead.' },
          { t: 'learn', h: 'Where each is used',
            md: 'Beam search suits jobs with one right answer, such as translating a sentence. For chat, sampling with a temperature or top-p, from Level 3, works better: beam search tends to give flat, repetitive text, because the likeliest sentence is rarely the most interesting.' },
          { t: 'code', q: 'Write `best_pair()`, which tries every first word and every word that can follow it, multiplies their chances, and returns the best pair with its chance rounded to 2 places. This is what beam search tries to find without trying everything.',
            starter: AI5_TABLE + `
def best_pair():
    return None, 0

print(best_pair())`,
            expect: "(['a', 'cat'], 0.36)",
            must: [[/for\s+\w+\s+in\s+table\s*\[\s*""\s*\]/, 'Try each first word: `for w1 in table[""]:`.'], [/for\s+\w+\s+in\s+table\s*\[\s*\w+\s*\]/, 'Then each word after it: `for w2 in table[w1]:`.']],
            nudge: 'Two loops, one inside the other, keeping the best pair and its chance so far.',
            hint: '`best, best_chance = None, 0`, then for each `w1` in `table[""]` and `w2` in `table[w1]`, `c = table[""][w1] * table[w1][w2]`, and keep it if `c > best_chance`. Return `best, round(best_chance, 2)`.',
            sol: AI5_TABLE + `
def best_pair():
    best, best_chance = None, 0
    for w1 in table[""]:
        for w2 in table[w1]:
            c = table[""][w1] * table[w1][w2]
            if c > best_chance:
                best = [w1, w2]
                best_chance = c
    return best, round(best_chance, 2)

print(best_pair())` }
        ]
      },
      {
        id: 'a19l3', title: 'Build: a draft and a check', blurb: 'Three stages: one word a pass, a quick draft, then speculative decoding', build: true,
        steps: [
          { t: 'learn', h: 'A fast guesser and a slow judge',
            md: 'A big model is slow, and runs once for every word it writes. Speculative decoding lets a small, fast model guess the next few words, and the big model checks them all in one pass, keeping every guess it agrees with. When the guesses are good, the big model runs far fewer times, and the text is exactly what it would have written alone.\n\nHere each model is a table of which word it writes next. They agree, except after “on”. Three stages, and your code carries over.',
            code: AI5_BIG + `
print(big["on"], small["on"])` },
          { t: 'code', q: 'Stage 1. Write `plain()`, which writes with the big model alone, one word a pass, from `"<s>"` until it writes `"."`. Return the sentence, without `"<s>"`, and the number of passes, and print them.',
            starter: AI5_BIG,
            expect: "('the cat sat on a mat .', 7)",
            must: [[/def\s+plain\s*\(\s*\)/, 'Write `def plain():`.'], [/big\s*\[\s*words\s*\[\s*-1\s*\]\s*\]/, 'The next word is `big[words[-1]]`.']],
            nudge: 'Keep a list of words starting with `"<s>"`, and add the big model’s next word until the last one is `"."`.',
            hint: '`words, passes = ["<s>"], 0`, then `while words[-1] != ".":` with `words.append(big[words[-1]])` and `passes += 1`. Return `" ".join(words[1:]), passes`.',
            sol: AI5_SPEC1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `draft(word, k)`, which lets the small model guess up to `k` words after `word`, stopping early at `"."`. Print its three guesses after `"<s>"`, and after `"on"`.',
            starter: AI5_SPEC1,
            expect: "('the cat sat on a mat .', 7)\n['the', 'cat', 'sat']\n['the', 'cat', 'sat']",
            must: [[/def\s+draft\s*\(\s*word\s*,\s*k\s*\)/, 'Write `def draft(word, k):`.'], [/small\s*\[\s*word\s*\]/, 'The guesses come from `small[word]`.']],
            nudge: 'Each guess becomes the word the next guess follows.',
            hint: '`out = []`, then `for _ in range(k):` with `if word == ".": break`, `word = small[word]` and `out.append(word)`. Return `out`.',
            sol: AI5_SPEC2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `speculative(k)`. Each pass, the small model drafts `k` words, and the big model keeps them in order while they match its own choice. Then, unless the sentence is finished, the big model adds its own next word. Print the result for `k` of 1, 3 and 5.',
            starter: AI5_SPEC2,
            expect: "('the cat sat on a mat .', 7)\n['the', 'cat', 'sat']\n['the', 'cat', 'sat']\n1 ('the cat sat on a mat .', 4)\n3 ('the cat sat on a mat .', 3)\n5 ('the cat sat on a mat .', 2)",
            must: [[/def\s+speculative\s*\(\s*k\s*\)/, 'Write `def speculative(k):`.'], [/draft\s*\(\s*words\s*\[\s*-1\s*\]\s*,\s*k\s*\)/, 'Each pass starts with `draft(words[-1], k)`.']],
            nudge: 'A guess is kept while it equals `big[words[-1]]`. Stop at the first one that doesn’t, and let the big model add its own word.',
            hint: 'Inside `while words[-1] != ".":`, `guess = draft(words[-1], k)` and `passes += 1`. Then `for g in guess:`, break if `g != big[words[-1]]`, else append it, and break if it’s `"."`. After the loop, `if words[-1] != ".": words.append(big[words[-1]])`.',
            sol: AI5_SPEC3,
            why: 'The same sentence, word for word, in 2 or 3 passes of the big model instead of 7. Real systems use exactly this trick, often with a small model of the same family as the draft.' }
        ]
      }
    ]
  },
  {
    id: 'a20', title: 'Changing a model cheaply',
    lessons: [
      {
        id: 'a20l1', title: 'Low-rank updates', blurb: 'A big change made from two thin matrices',
        steps: [
          { t: 'learn', h: 'Too many to train',
            md: 'Fine-tuning a model on new data normally moves every weight, and training needs several times the model’s memory: a slope and the optimiser’s numbers for each weight. For a big model that’s out of reach of most computers.\n\nOne matrix in a big model can be 4096 by 4096.',
            code: `d = 4096
print(d * d, "numbers in one matrix")` },
          { t: 'learn', h: 'Two thin matrices',
            md: 'Low-rank adaptation, LoRA, leaves the big matrix frozen and trains two thin ones beside it: A, which is d by r, and B, which is r by d. (The LoRA paper names them the other way round.) Their product is a full d by d change, made from far fewer numbers. r is the rank, often 8 or 16.',
            code: `d = 4096
for r in [4, 8, 64]:
    small = 2 * d * r
    print("rank", r, small, "numbers,",
          d * d // small, "times fewer")` },
          { t: 'learn', h: 'The product, by hand',
            md: 'Here A is 3 by 1 and B is 1 by 3. Multiplying them gives a full 3 by 3 change from only six numbers. Each row of the change is B, scaled by one number from A, which is what “rank 1” means.',
            code: AI5_MATMUL + `
A = [[1], [2], [0]]
B = [[0.5, 0, -1]]
for row in matmul(A, B):
    print(row)` },
          { t: 'choice', q: 'Why is a rank-8 update so much smaller than a full one, when d is 4096?',
            opts: ['It stores two thin matrices, not one square one', 'It stores only the weights that aren’t nought', 'It keeps every weight in 8 bits instead of 16', 'It trains for 8 steps instead of thousands'], a: 0,
            why: 'Two matrices of 4096 by 8 hold 65,536 numbers. One of 4096 by 4096 holds over 16 million. The product still changes every weight.' },
          { t: 'code', q: 'Write `add(m, n)`, which adds two matrices number by number. Use it to add the rank-1 change `matmul(A, B)` to the frozen `W`, and print each row of the result.',
            starter: AI5_MATMUL + `
W = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
A = [[1], [2], [0]]
B = [[0.5, 0, -1]]`,
            expect: '[1.5, 0, -1]\n[1.0, 1, -2]\n[0.0, 0, 1]',
            must: [[/def\s+add\s*\(\s*m\s*,\s*n\s*\)/, 'Write `def add(m, n):`.'], [/matmul\s*\(\s*A\s*,\s*B\s*\)/, 'Add `matmul(A, B)` to `W`.']],
            nudge: 'Go through the rows of both together with `zip`, and add each pair of numbers.',
            hint: '`out = []`, then `for r1, r2 in zip(m, n): out.append([x + y for x, y in zip(r1, r2)])`, and `return out`. Then `for row in add(W, matmul(A, B)): print(row)`.',
            sol: AI5_MATMUL + `
W = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
A = [[1], [2], [0]]
B = [[0.5, 0, -1]]

def add(m, n):
    out = []
    for r1, r2 in zip(m, n):
        out.append([x + y
                    for x, y in zip(r1, r2)])
    return out

for row in add(W, matmul(A, B)):
    print(row)` }
        ]
      },
      {
        id: 'a20l2', title: 'Training an adapter', blurb: 'Only the small parts move',
        steps: [
          { t: 'learn', h: 'Start at nothing',
            md: 'An adapter starts with one of its parts at nought, so the change is nought and the model behaves exactly as it did. Here the frozen weight is 2, the adapter is `a` times `b`, and `b` starts at nought. The new job is “times 3”, so the loss starts high.',
            code: AI5_ADAPT + `
print(out(3), loss())` },
          { t: 'learn', h: 'Train only a and b',
            md: 'Each step works out the slopes for `a` and `b` only, and moves them. `w` is never touched. Because `b` starts at nought, at first only `b` moves, and then both do.',
            code: AI5_ADAPT + `
for step in range(1, 41):
    ga, gb = 0, 0
    for x, y in data:
        err = out(x) - y
        ga += 2 * err * x * b
        gb += 2 * err * x * a
    a -= 0.01 * ga
    b -= 0.01 * gb
    if step in [1, 10, 40]:
        print(step, round(a * b, 3),
              round(loss(), 4))
print("w is still", w)` },
          { t: 'learn', h: 'Swap it out',
            md: 'The frozen weight never changed, so the original model is still there: leave the adapter out, and it’s back. One base model can carry many small adapters, one for each job, swapped in when needed.',
            code: AI5_ADAPT + `
a, b = 2.0, 0.5
print("with:", out(3))
print("without:", w * 3)` },
          { t: 'choice', q: 'An adapter has been trained. How do you get the original model back?',
            opts: ['Leave the adapter out: the frozen weights never changed', 'Train the whole model again on the old data', 'Subtract all the new training data from it', 'You can’t: the adapter changed it for good'], a: 0,
            why: 'Only the adapter learned. The model underneath is the same file it always was.' },
          { t: 'code', q: 'Write the two slope lines inside the loop: for each example, `ga` gains `2 * err * x * b`, and `gb` gains `2 * err * x * a`. Train for 40 steps at 0.01, then print `w`, the adapter’s change `a * b` and the loss, rounded to 3 and 4 places.',
            starter: AI5_ADAPT + `
for step in range(40):
    ga, gb = 0, 0
    for x, y in data:
        err = out(x) - y
    a -= 0.01 * ga
    b -= 0.01 * gb
print(w, round(a * b, 3), round(loss(), 4))`,
            expect: '2.0 1.0 0.0',
            must: [[/ga\s*\+=\s*2\s*\*\s*err\s*\*\s*x\s*\*\s*b/, 'Add `2 * err * x * b` to `ga`.'], [/gb\s*\+=\s*2\s*\*\s*err\s*\*\s*x\s*\*\s*a/, 'Add `2 * err * x * a` to `gb`.']],
            mustNot: [[/^\s*w\s*-=|^\s*w\s*=\s*w/m, 'Leave `w` frozen: only `a` and `b` are trained.']],
            nudge: 'Each slope is the error, times the input, times the other part of the adapter.',
            hint: 'Under `err = out(x) - y`, add `ga += 2 * err * x * b` and `gb += 2 * err * x * a`.',
            sol: AI5_ADAPT + `
for step in range(40):
    ga, gb = 0, 0
    for x, y in data:
        err = out(x) - y
        ga += 2 * err * x * b
        gb += 2 * err * x * a
    a -= 0.01 * ga
    b -= 0.01 * gb
print(w, round(a * b, 3), round(loss(), 4))` }
        ]
      },
      {
        id: 'a20l3', title: 'Build: an adapter for a new job', blurb: 'Three stages: the old model, a rank-1 adapter, and both side by side', build: true,
        steps: [
          { t: 'learn', h: 'A new job for an old model',
            md: 'The frozen model `W` passes its two inputs straight through. The new job wants the first output to be the sum of both inputs. That change is rank 1, so a rank-1 adapter, `av` and `bv`, can learn it without touching `W`.\n\nThree stages, and your code carries over.',
            code: AI5_JOB + `
for x, y in data:
    print(x, "should give", y)` },
          { t: 'code', q: 'Stage 1. Write `base(x)`, the frozen model: `W` times `x`. Write `loss(f)`, the squared errors of model `f` over `data`, added up and rounded to 4 places. Print the base model’s loss on the new job.',
            starter: AI5_JOB,
            expect: 'base 3',
            must: [[/def\s+base\s*\(\s*x\s*\)/, 'Write `def base(x):`.'], [/def\s+loss\s*\(\s*f\s*\)/, 'Write `def loss(f):`, which takes the model as `f`.']],
            nudge: '`loss` calls `f(x)` for each example and compares both outputs with `y`.',
            hint: '`base` returns `[W[0][0] * x[0] + W[0][1] * x[1], W[1][0] * x[0] + W[1][1] * x[1]]`. In `loss`, add `(o[0] - y[0]) ** 2` and `(o[1] - y[1]) ** 2` for each example, where `o = f(x)`.',
            sol: AI5_JOB1 },
          { t: 'code', carry: true, q: 'Stage 2. Add the adapter: `av` starts at `[0.5, 0.5]` and `bv` at `[0.0, 0.0]`, and `tuned(x)` adds `av` times `bv · x` to the base output. Write `train(steps, rate)`, which moves only `av` and `bv`. Print the loss before, then after 200 steps at 0.02.',
            starter: AI5_JOB1,
            expect: 'base 3\nbefore 3.0\nafter 0.0',
            must: [[/def\s+tuned\s*\(\s*x\s*\)/, 'Write `def tuned(x):`.'], [/def\s+train\s*\(\s*steps\s*,\s*rate\s*\)/, 'Write `def train(steps, rate):`.'], [/train\s*\(\s*200\s*,\s*0\.02\s*\)/, 'Train with `train(200, 0.02)`.']],
            mustNot: [[/W\s*\[\s*\d\s*\]\s*\[\s*\d\s*\]\s*[-+]=/, 'Leave `W` frozen: only `av` and `bv` are trained.']],
            nudge: 'With `s` as `bv · x`, and `e` as twice the error of output `i`: `av[i]` gains `e * s`, and each `bv[j]` gains `e * av[i] * x[j]`.',
            hint: 'In `train`, for each step: `ga, gb = [0, 0], [0, 0]`; for each example, `o = tuned(x)`, `s = bv[0] * x[0] + bv[1] * x[1]`, then for `i` in 0 and 1, `e = 2 * (o[i] - y[i])`, `ga[i] += e * s`, and for `j` in 0 and 1, `gb[j] += e * av[i] * x[j]`. Then move each by `rate` times its slope.',
            sol: AI5_JOB2 },
          { t: 'code', carry: true, q: 'Stage 3. Show that both jobs are still there: print the base model’s output for `[2, 1]`, the tuned model’s output rounded to 2 places, and `W` itself.',
            starter: AI5_JOB2,
            expect: 'base 3\nbefore 3.0\nafter 0.0\n[2, 1]\n[3.0, 1.0]\n[[1, 0], [0, 1]]',
            must: [[/base\s*\(\s*\[\s*2\s*,\s*1\s*\]\s*\)/, 'Print `base([2, 1])`.'], [/tuned\s*\(\s*\[\s*2\s*,\s*1\s*\]\s*\)/, 'Print the tuned output for `[2, 1]`.']],
            nudge: 'Three prints. Round each tuned output with a list comprehension.',
            hint: '`print(base([2, 1]))`, `print([round(v, 2) for v in tuned([2, 1])])` and `print(W)`.',
            sol: AI5_JOB3,
            why: 'Four numbers learned a new job, and the old model is untouched beside it. That completes Level 5, and the AI from scratch course: from counting which word follows which, all the way to shrinking, teaching, speeding up and adapting a model, every idea built by hand.' }
        ]
      }
    ]
  }
);
