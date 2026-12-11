/* AI from scratch, Level 2 (units a5 to a8): a network with layers, training many weights at once, longer context, and attention in miniature.
   Everything is plain Python, as in Level 1 (course-ai.js): no libraries beyond math and random.
   Outputs are checked exactly, so:
     nothing a task prints depends on random numbers (the engine's random differs from ordinary Python's; the one example that uses a seed
     was chosen by running it in the engine, and its card says that some seeds fail);
     nothing is rounded where the true value sits exactly on a half, which the two Pythons could round differently.
   The small network learns XOR by nudging each weight in turn. That is slow, and the lessons say so: real training passes the blame back.
   No line of code is over 46 characters, so nothing wraps on a phone. Check with: python3 check-py.py ai */
var AI2_NEURON = `def step(x):
    return 1 if x > 0 else 0

def neuron(inputs, weights, bias):
    total = bias
    for x, w in zip(inputs, weights):
        total += x * w
    return step(total)
`;
/* prints the four rows of a truth table for a function of two inputs */
var AI2_TABLE = (name) => `
for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, ` + name + `(a, b))`;
var AI2_LAYER = (body) => `def relu(x):
    return x if x > 0 else 0

def layer(inputs, weights, biases):
    out = []
` + body + `    return out
`;
var AI2_LAYER_BODY = `    for row, bias in zip(weights, biases):
        total = bias
        for x, w in zip(inputs, row):
            total += x * w
        out.append(relu(total))
`;
var AI2_XW = `w1 = [[1, 1], [1, 1]]
b1 = [0, -1]
w2 = [[1, -2]]
b2 = [0]
`;
var AI2_CHAIN = `x = 2
target = 9

def loss(w1, w2):
    hidden = w1 * x
    out = w2 * hidden
    return (out - target) ** 2

w1, w2 = 0.5, 3
`;
var AI2_UPHILL = (sign) => `x = 2
target = 9
w1, w2 = 0.5, 3
rate = 0.01

for lap in range(20):
    hidden = w1 * x
    out = w2 * hidden
    d_out = 2 * (out - target)
    d_w2 = d_out * hidden
    d_w1 = d_out * w2 * x
    w1 = w1 ` + sign + ` rate * d_w1
    w2 = w2 ` + sign + ` rate * d_w2

print(round(w2 * w1 * x, 2))`;
/* the 2-2-1 network that learns XOR: nine numbers in one list */
var AI2_DATA = `import math

data = [([0, 0], 0), ([0, 1], 1),
        ([1, 0], 1), ([1, 1], 0)]
`;
var AI2_FORWARD = `def forward(w, x):
    a, b = x
    h1 = math.tanh(w[0] * a + w[1] * b + w[2])
    h2 = math.tanh(w[3] * a + w[4] * b + w[5])
    return w[6] * h1 + w[7] * h2 + w[8]
`;
var AI2_LOSS = `def loss(w):
    total = 0
    for x, y in data:
        total += (forward(w, x) - y) ** 2
    return total / len(data)
`;
var AI2_SLOPES = `def slopes(w):
    base = loss(w)
    out = []
    for i in range(len(w)):
        nudged = w[:]
        nudged[i] += 0.001
        rise = loss(nudged) - base
        out.append(rise / 0.001)
    return out
`;
var AI2_START = `start = [0.5, -0.4, 0.1, 0.3, 0.6, -0.2,
         0.7, -0.5, 0.0]
`;
var AI2_NET = AI2_DATA + `
` + AI2_FORWARD + `
` + AI2_LOSS + `
` + AI2_SLOPES;
var AI2_TRAIN = `def train(w, laps, rate):
    for lap in range(laps):
        g = slopes(w)
        for i in range(len(w)):
            w[i] -= rate * g[i]
    return w
`;
var AI2_ANSWERS = `print([round(forward(w, x)) for x, y in data])`;
var AI2_SIMPLE = (body) => `def loss(w):
    return ((w[0] - 3) ** 2 + (w[1] + 1) ** 2
            + (w[2] - 0.5) ** 2)

def slopes(w):
    out = []
` + body + `    return out
`;
var AI2_SIMPLE_BODY = `    base = loss(w)
    for i in range(len(w)):
        nudged = w[:]
        nudged[i] += 0.001
        rise = loss(nudged) - base
        out.append(rise / 0.001)
`;
/* the build, a6l3: what each stage starts from */
var AI2_B_HEAD = AI2_DATA + `
` + AI2_START;
var AI2_B1 = AI2_B_HEAD + `
` + AI2_FORWARD + `
print(round(forward(start, [0, 1]), 2))
print(round(forward(start, [1, 1]), 2))
`;
var AI2_B2 = AI2_B1 + `
` + AI2_LOSS + `
` + AI2_SLOPES + `
print(round(loss(start), 4))
print(round(slopes(start)[8], 2))
`;
var AI2_B3 = AI2_B2 + `
w = start[:]
for lap in range(300):
    g = slopes(w)
    for i in range(len(w)):
        w[i] -= 0.3 * g[i]

print(loss(w) < 0.01)
` + AI2_ANSWERS + `
`;
/* a7: the names again, two letters back */
var AI2_NAMES = `names = ["mina", "nami", "anna", "mani",
         "nina", "amin", "iman", "aman"]
`;
var AI2_THREE = `three = {}
for name in names:
    text = ".." + name + "."
    for i in range(2, len(text)):
        ctx = text[i - 2:i]
        nxt = text[i]
        if ctx not in three:
            three[ctx] = {}
        row = three[ctx]
        row[nxt] = row.get(nxt, 0) + 1
`;
var AI2_TWO = `two = {}
for name in names:
    text = "." + name + "."
    for a, b in zip(text, text[1:]):
        if a not in two:
            two[a] = {}
        two[a][b] = two[a].get(b, 0) + 1
`;
var AI2_SHARE = `def share(row, symbol):
    total = sum(row.values())
    return row.get(symbol, 0) / total
`;
var AI2_VEC = `vocab = [".", "a", "i", "m", "n"]
vec = {
    ".": [0.0, 0.0],
    "a": [1.0, 0.2], "i": [0.9, 0.4],
    "m": [-0.8, 0.5], "n": [-0.7, 0.6],
}
out = {
    ".": [0.0, 0.0, 0.4, 0.0],
    "a": [0.2, 0.0, -1.5, 0.3],
    "i": [0.3, 0.1, -1.2, 0.2],
    "m": [-0.2, 0.0, 1.4, 0.2],
    "n": [-0.3, 0.1, 1.5, 0.3],
}
`;
var AI2_DOT = `def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total += x * y
    return total
`;
var AI2_SOFT = `def softmax(scores):
    powers = [math.exp(s) for s in scores]
    total = sum(powers)
    return [p / total for p in powers]
`;
var AI2_SHOW = `def show(values):
    print([round(v, 2) for v in values])
`;
/* a8: attention */
var AI2_MIX = (body) => `def mix(vectors, weights):
    out = [0.0] * len(vectors[0])
` + body + `    return out
`;
var AI2_MIX_BODY = `    for v, w in zip(vectors, weights):
        for i in range(len(v)):
            out[i] += v[i] * w
`;
var AI2_WORDS = `value = {
    "the": [0.1, 0.1], "muddy": [0.7, -0.5],
    "river": [0.9, -0.3], "bank": [0.0, 0.2],
    "money": [-0.8, 0.6],
}
`;
var AI2_KEYS = `key = {
    "the": [0.0, 0.1], "muddy": [0.6, 0.2],
    "river": [1.0, 0.9], "money": [0.9, 1.0],
    "bank": [0.2, 0.1],
}
query = [1.2, 1.1]
`;
var AI2_ATT_HEAD = `import math

` + AI2_WORDS + AI2_KEYS + `
` + AI2_DOT + `
` + AI2_SOFT + `
` + AI2_MIX(AI2_MIX_BODY) + `
` + AI2_SHOW;
var AI2_A0 = AI2_ATT_HEAD + `
words = ["the", "muddy", "river", "bank"]
scores = []
`;
var AI2_A1 = AI2_ATT_HEAD + `
words = ["the", "muddy", "river", "bank"]
scores = []
for w in words:
    scores.append(dot(query, key[w]))
show(scores)
`;
var AI2_A2 = AI2_A1 + `
weights = softmax(scores)
show(weights)
`;
var AI2_A3 = AI2_A2 + `
def attend(words, query):
    keys = [key[w] for w in words]
    scores = [dot(query, k) for k in keys]
    weights = softmax(scores)
    vectors = [value[w] for w in words]
    return mix(vectors, weights)

show(attend(words, query))
show(attend(["the", "money", "bank"], query))
`;

COURSE_AI.units.push(
  {
    id: 'a5', title: 'A network with layers',
    lessons: [
      {
        id: 'a5l1', title: 'One neuron isn’t enough', blurb: 'What a single neuron can’t learn, and how a second layer fixes it',
        steps: [
          { t: 'learn', h: 'A neuron draws one line',
            md: 'Level 1 ended with a table of scores that trained itself. Real models aren’t tables. They’re layers of neurons, and this level builds one.\n\nStart with a single neuron whose answer is a plain yes or no: 1 when its total is above nought, and 0 otherwise. With these weights it says yes when either input is on. That’s the rule called OR.',
            code: AI2_NEURON + `
def either(a, b):
    return neuron([a, b], [1, 1], -0.5)
` + AI2_TABLE('either') },
          { t: 'choice', q: 'With weights `[1, 1]`, which bias makes the neuron answer 1 only when both inputs are 1?',
            opts: ['`-1.5`', '`-0.5`', '`0.5`', '`-2.5`'], a: 0,
            why: 'Both inputs on gives a total of 2 - 1.5, which is above nought. One input on gives 1 - 1.5, which isn’t. A bias of -2.5 would never say yes.' },
          { t: 'learn', h: 'One line can’t do it',
            md: 'Now the rule called XOR: yes when one input is on, but not both. This search tries 150 different neurons on its four cases, and none gets more than three right.\n\nIt isn’t a matter of searching harder. A neuron splits its inputs with one straight line, and no single line has the two yes cases on one side and the two no cases on the other.',
            code: AI2_NEURON + `
cases = [(0, 0, 0), (0, 1, 1),
         (1, 0, 1), (1, 1, 0)]

def score(w1, w2, bias):
    right = 0
    for a, b, want in cases:
        got = neuron([a, b], [w1, w2], bias)
        if got == want:
            right += 1
    return right

tries = [-2, -1, 0, 1, 2]
biases = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]
best = 0
for w1 in tries:
    for w2 in tries:
        for bias in biases:
            s = score(w1, w2, bias)
            best = max(best, s)
print("Best of 150:", best, "out of 4")` },
          { t: 'choice', q: 'Why can’t one neuron learn XOR?',
            opts: ['One straight line can’t separate its yes cases from its no cases', 'It needs more than two inputs', 'The weights would have to be larger than 2', 'It can, given enough training'], a: 0,
            why: 'No amount of training helps, because the shape is wrong. The fix is more neurons, arranged in layers.' },
          { t: 'learn', h: 'Two layers can',
            md: 'Use two neurons to ask two easier questions. Is either input on? Are they not both on? Then a third neuron asks whether both of those answers are yes.\n\nThe two in the middle are called a hidden layer. Each draws a line of its own, and the last neuron combines them. That’s the whole idea of a deep network: simple questions, stacked.',
            code: AI2_NEURON + `
def xor(a, b):
    either = neuron([a, b], [1, 1], -0.5)
    not_both = neuron([a, b], [-1, -1], 1.5)
    pair = [either, not_both]
    return neuron(pair, [1, 1], -1.5)
` + AI2_TABLE('xor') },
          { t: 'code', q: 'Make this neuron an AND: it should answer 1 only when both inputs are 1. Change the weights and the bias, and leave the rest alone.',
            starter: AI2_NEURON + `
weights = [0, 0]
bias = 0

def both(a, b):
    return neuron([a, b], weights, bias)
` + AI2_TABLE('both'),
            expect: '0 0 0\n0 1 0\n1 0 0\n1 1 1',
            must: [[/neuron\s*\(\s*\[\s*a\s*,\s*b\s*\]\s*,\s*weights\s*,\s*bias\s*\)/, 'Keep `both` as it is: it asks the neuron, using your weights and your bias.']],
            nudge: 'Both inputs on must push the total above nought. One on its own mustn’t.',
            hint: '`weights = [1, 1]` and `bias = -1.5`. Two inputs give 0.5, and one gives -0.5.',
            sol: AI2_NEURON + `
weights = [1, 1]
bias = -1.5

def both(a, b):
    return neuron([a, b], weights, bias)
` + AI2_TABLE('both') },
          { t: 'code', q: 'Finish `same`, which answers 1 when its two inputs match. `both` is already there. Make `neither` a neuron that answers 1 when neither input is on. Then return a neuron that answers 1 when either `both` or `neither` is.',
            starter: AI2_NEURON + `
def same(a, b):
    both = neuron([a, b], [1, 1], -1.5)
    neither = 0
    pair = [both, neither]
    return 0
` + AI2_TABLE('same'),
            expect: '0 0 1\n0 1 0\n1 0 0\n1 1 1',
            must: [[/neither\s*=\s*neuron\s*\(/, 'Make `neither` a neuron: negative weights and a small positive bias answer 1 only when both inputs are off.'], [/return\s+neuron\s*\(/, 'Return a third neuron that looks at `both` and `neither`.']],
            mustNot: [[/a\s*==\s*b|a\s*!=\s*b/, 'Build it from neurons alone, without comparing `a` and `b` directly.']],
            nudge: 'It’s the same shape as `xor`: two neurons ask easier questions, and a third combines their answers.',
            hint: '`neither = neuron([a, b], [-1, -1], 0.5)` and `return neuron(pair, [1, 1], -0.5)`.',
            sol: AI2_NEURON + `
def same(a, b):
    both = neuron([a, b], [1, 1], -1.5)
    neither = neuron([a, b], [-1, -1], 0.5)
    pair = [both, neither]
    return neuron(pair, [1, 1], -0.5)
` + AI2_TABLE('same') }
        ]
      },
      {
        id: 'a5l2', title: 'A forward pass', blurb: 'Layers as lists of weights, and data flowing through them',
        steps: [
          { t: 'learn', h: 'Neurons side by side',
            md: 'A layer is several neurons that all look at the same inputs. Each has a row of weights and a bias, so a layer is a list of rows and a list of biases.\n\nThis layer also swaps the yes-or-no answer for something gentler. `relu` passes a positive total through as it is, and turns a negative one into nought. An answer that can be a little bigger or smaller is what makes training possible later.',
            code: AI2_LAYER(AI2_LAYER_BODY) + `
print(layer([2, 1],
            [[1, 1], [1, -1], [-1, -1]],
            [0, 0, 0]))` },
          { t: 'choice', q: 'A layer has 3 inputs and 4 neurons. How many numbers does training have to find for it?',
            opts: ['16: twelve weights and four biases', '12: three for each neuron', '7: one for each input and one for each neuron', '4: one for each neuron'], a: 0,
            why: 'Each of the 4 neurons has a weight for each of the 3 inputs, and a bias of its own. Counts like this are what “a model with a billion parameters” means.' },
          { t: 'learn', h: 'One layer feeds the next',
            md: 'A forward pass sends the inputs through the first layer, and that layer’s outputs through the next. Here the weights are chosen by hand, and the network works out XOR again, this time with `relu`.\n\nThe squash between the layers matters. Without it, two layers of plain sums collapse into one layer of plain sums, and the network could do nothing a single layer can’t.',
            code: AI2_LAYER(AI2_LAYER_BODY) + `
` + AI2_XW + `
hidden = layer([1, 0], w1, b1)
print(hidden)
print(layer(hidden, w2, b2))` },
          { t: 'blank', q: 'Finish the layer', code: `for row, bias in ___(weights, biases):\n    total = bias\n    for x, w in zip(inputs, row):\n        total += x * w\n    out.append(___(total))`, gaps: ['zip', 'relu'],
            opts: ['zip', 'relu', 'len', 'step'],
            why: '`zip` hands over each neuron’s row with its bias. `relu` is the squash: it keeps a positive total and flattens a negative one.' },
          { t: 'code', q: 'Write the body of `layer`. For each row of weights and its bias, add up the bias and each input times its weight, pass the total through `relu`, and collect the results.',
            starter: AI2_LAYER(`
`) + `
inputs = [1, 2]
rows = [[1, 0], [0, 1], [1, 1]]
print(layer(inputs, rows, [0, 0, -5]))
print(layer([3], [[2], [-2]], [1, 1]))`,
            expect: '[1, 2, 0]\n[7, 0]',
            vary: { name: 'inputs', cases: [['[2, 2]', '[2, 2, 0]\n[7, 0]'], ['[4, 3]', '[4, 3, 2]\n[7, 0]']] },
            nudge: 'Two loops, one inside the other: the outer one over the neurons, the inner one over the inputs.',
            hint: '`for row, bias in zip(weights, biases):` then `total = bias`, an inner `for x, w in zip(inputs, row): total += x * w`, and `out.append(relu(total))`.',
            sol: AI2_LAYER(AI2_LAYER_BODY) + `
inputs = [1, 2]
rows = [[1, 0], [0, 1], [1, 1]]
print(layer(inputs, rows, [0, 0, -5]))
print(layer([3], [[2], [-2]], [1, 1]))` },
          { t: 'code', q: 'Write `forward`, which sends two inputs through the hidden layer and then the output layer, and returns the single number that comes out.',
            starter: AI2_LAYER(AI2_LAYER_BODY) + `
` + AI2_XW + `
def forward(a, b):
    return 0
` + AI2_TABLE('forward'),
            expect: '0 0 0\n0 1 1\n1 0 1\n1 1 0',
            must: [[/layer\s*\([\s\S]*layer\s*\(/, 'Call `layer` twice inside `forward`: once with `w1` and `b1`, and once with `w2` and `b2`.']],
            nudge: 'The first layer’s output is the second layer’s input. The second layer returns a list with one number in it.',
            hint: '`hidden = layer([a, b], w1, b1)` then `return layer(hidden, w2, b2)[0]`.',
            sol: AI2_LAYER(AI2_LAYER_BODY) + `
` + AI2_XW + `
def forward(a, b):
    hidden = layer([a, b], w1, b1)
    return layer(hidden, w2, b2)[0]
` + AI2_TABLE('forward') }
        ]
      },
      {
        id: 'a5l3', title: 'Passing the blame back', blurb: 'How a network works out which weights to change',
        steps: [
          { t: 'learn', h: 'Every weight gets a slope',
            md: 'Level 1 trained one weight by asking which way was downhill. A network has many weights, and each needs a slope of its own.\n\nThe plain way is to nudge one weight, hold the rest still, and see how the loss moves. Here is a tiny chain of two weights. Its answer should be 9, and it’s 3.',
            code: AI2_CHAIN + `tiny = 0.0001
here = loss(w1, w2)
up1 = loss(w1 + tiny, w2) - here
up2 = loss(w1, w2 + tiny) - here
print(round(up1 / tiny, 1))
print(round(up2 / tiny, 1))` },
          { t: 'choice', q: 'The slope for `w1` is -72 and the slope for `w2` is -12. What does that say?',
            opts: ['Raising either lowers the loss, and `w1` matters six times as much', 'Lowering either weight lowers the loss', '`w2` should change six times as much as `w1`', 'The loss can’t be made any lower than it is now'], a: 0,
            why: 'A negative slope means the loss falls as the weight rises. The steeper the slope, the bigger the step that weight takes.' },
          { t: 'learn', h: 'The same slopes, without nudging',
            md: 'There’s a quicker way to the same numbers. Start at the end, with how wrong the answer is, and pass the blame back one link at a time.\n\nThe answer is 6 too low, so the loss’s slope at the output is twice that: -12. `w2` multiplies the hidden value, so its share of the blame is -12 times that value. The hidden value gets -12 times `w2`, and `w1` gets that times `x`.\n\nThis is the chain rule, and it gives -72 and -12 again.',
            code: AI2_CHAIN + `hidden = w1 * x
out = w2 * hidden
d_out = 2 * (out - target)
d_w2 = d_out * hidden
d_hidden = d_out * w2
d_w1 = d_hidden * x
print(d_w1, d_w2)` },
          { t: 'learn', h: 'Why it matters',
            md: 'Nudging needs a whole forward pass for every weight. With a million weights, that’s a million passes to take one step.\n\nPassing the blame back gets every slope from one pass forwards and one pass backwards. It’s called backpropagation, and it’s the reason networks with billions of weights can be trained at all.\n\nThe next unit trains a network by nudging, because nudging is easy to read. Keep in mind that real training does this bookkeeping instead.' },
          { t: 'choice', q: 'A network has 10,000 weights. Roughly how many forward passes does one training step need, by nudging and by backpropagation?',
            opts: ['About 10,000 by nudging, and one by backpropagation', 'One by nudging, and about 10,000 by backpropagation', 'About 10,000 either way', 'One either way'], a: 0,
            why: 'Nudging tries each weight in turn. Backpropagation does one pass forwards, then one backwards that shares out the blame.' },
          { t: 'code', q: 'This chain has three weights. The slope at the output and the slope for `w3` are worked out. Pass the blame back for the rest: `d_h2`, `d_w2`, `d_h1` and `d_w1`.',
            starter: `x = 1
target = 10
w1, w2, w3 = 2, 1, 3

h1 = w1 * x
h2 = w2 * h1
out = w3 * h2

d_out = 2 * (out - target)
d_w3 = d_out * h2
d_h2 = 0
d_w2 = 0
d_h1 = 0
d_w1 = 0
print(d_w1, d_w2, d_w3)`,
            expect: '-24 -48 -16',
            vary: { name: 'target', cases: [['4', '12 24 8'], ['6', '0 0 0']] },
            nudge: 'Each value passes its blame to the two things that were multiplied to make it. A weight’s share is the blame times the value it multiplied.',
            hint: '`d_h2 = d_out * w3`, `d_w2 = d_h2 * h1`, `d_h1 = d_h2 * w2`, `d_w1 = d_h1 * x`.',
            sol: `x = 1
target = 10
w1, w2, w3 = 2, 1, 3

h1 = w1 * x
h2 = w2 * h1
out = w3 * h2

d_out = 2 * (out - target)
d_w3 = d_out * h2
d_h2 = d_out * w3
d_w2 = d_h2 * h1
d_h1 = d_h2 * w2
d_w1 = d_h1 * x
print(d_w1, d_w2, d_w3)` },
          { t: 'fix', q: 'This loop should train the chain until its answer is 9. The answer gets worse with every lap. Find out why, and fix it.',
            starter: AI2_UPHILL('+'),
            expect: '9.0',
            vary: { name: 'target', cases: [['12', '12.0'], ['6', '6.0']] },
            nudge: 'The slopes are right. Look at which way each step moves the weights.',
            hint: 'A step downhill goes against the slope: `w1 = w1 - rate * d_w1` and `w2 = w2 - rate * d_w2`.',
            sol: AI2_UPHILL('-'),
            why: 'The slope points uphill, so training subtracts it. A plus sign there is one of the commonest bugs in machine learning, and the loss rising is how you spot it.' }
        ]
      }
    ]
  },
  {
    id: 'a6', title: 'Training a small network',
    lessons: [
      {
        id: 'a6l1', title: 'Many weights at once', blurb: 'One list of weights, one slope for each, one step for all',
        steps: [
          { t: 'learn', h: 'All the weights in one list',
            md: 'Here is a whole network in one function: two hidden neurons and one output, nine numbers in all. The first three belong to one hidden neuron, the next three to the other, and the last three to the output.\n\nThe squash is `math.tanh`, a smooth curve from -1 to 1. A smooth curve has a slope everywhere, which a yes-or-no step doesn’t, so training has something to follow.\n\nThe data is XOR, and with these starting weights the network is nowhere near.',
            code: AI2_DATA + `
` + AI2_FORWARD + `
` + AI2_START + `
for x, y in data:
    print(x, y, round(forward(start, x), 2))` },
          { t: 'learn', h: 'A slope for each',
            md: '`slopes` does for nine weights what Level 1 did for one. It nudges each weight in turn, on a copy of the list, and records how the loss moved.\n\nThe result is a list of nine slopes, and together they point uphill. The last weight has the steepest slope here, so it will move the most.',
            code: AI2_NET + `
` + AI2_START + `
print(round(loss(start), 4))
print([round(s, 2) for s in slopes(start)])` },
          { t: 'choice', q: 'Why does `slopes` nudge a copy of the list, `w[:]`, and not the list itself?',
            opts: ['So that each weight is nudged on its own, with the others as they were', 'Because lists can’t be changed inside a function', 'To make the function run faster', 'So that the loss is worked out twice'], a: 0,
            why: 'A slope says what happens when one weight moves and the rest stay still. Nudging the real list would leave every earlier nudge in place.' },
          { t: 'learn', h: 'One step for all',
            md: 'A step of training moves every weight against its own slope, all at once. One step barely helps. A few hundred turn nonsense into XOR.\n\nNothing here was designed for XOR. The same loop would fit any data you gave it, which is the point: the network isn’t told the rule, it finds weights that fit the examples.',
            code: AI2_NET + `
` + AI2_START + `
w = start[:]
for lap in range(1, 301):
    g = slopes(w)
    for i in range(len(w)):
        w[i] -= 0.3 * g[i]
    if lap in [1, 100, 300]:
        print(lap, round(loss(w), 3))
` + AI2_ANSWERS },
          { t: 'code', q: 'Write the body of `slopes` for any list of weights. Work out the loss once, then for each position nudge a copy by 0.001 and record how much the loss rose, divided by 0.001.',
            starter: AI2_SIMPLE(`
`) + `
w = [0, 0, 0]
print([round(s, 1) for s in slopes(w)])`,
            expect: '[-6.0, 2.0, -1.0]',
            vary: { name: 'w', cases: [['[3, -1, 2]', '[0.0, 0.0, 3.0]'], ['[4, 0, 0.5]', '[2.0, 2.0, 0.0]']] },
            nudge: 'It’s Level 1’s slope, in a loop: one copy of the list for each weight, with one number in it changed.',
            hint: '`base = loss(w)`, then `for i in range(len(w)):` with `nudged = w[:]`, `nudged[i] += 0.001` and `out.append((loss(nudged) - base) / 0.001)`.',
            sol: AI2_SIMPLE(AI2_SIMPLE_BODY) + `
w = [0, 0, 0]
print([round(s, 1) for s in slopes(w)])` },
          { t: 'code', q: 'Train it. Take 100 steps with a rate of 0.1: each step works out the slopes, then moves every weight against its own. Print the weights, each rounded to 2 places.',
            starter: AI2_SIMPLE(AI2_SIMPLE_BODY) + `
w = [0, 0, 0]
rate = 0.1
`,
            expect: '[3.0, -1.0, 0.5]',
            vary: { name: 'rate', cases: [['0.01', '[2.6, -0.87, 0.43]'], ['0.02', '[2.95, -0.98, 0.49]']] },
            must: [[/slopes\s*\(\s*w\s*\)/, 'Each step starts by working out the slopes at the current weights: `g = slopes(w)`.'], [/for\s[\s\S]*for\s/, 'Two loops: one over the 100 steps, and one inside it over the weights.']],
            nudge: 'An outer loop for the steps, and an inner one that moves each weight.',
            hint: '`for step in range(100):` with `g = slopes(w)` and `for i in range(len(w)): w[i] -= rate * g[i]` inside. Then `print([round(v, 2) for v in w])`.',
            sol: AI2_SIMPLE(AI2_SIMPLE_BODY) + `
w = [0, 0, 0]
rate = 0.1
for step in range(100):
    g = slopes(w)
    for i in range(len(w)):
        w[i] -= rate * g[i]

print([round(v, 2) for v in w])`,
            why: 'The loss was lowest at 3, -1 and 0.5, and the loop found all three without being told. Nine weights or nine billion, the loop is the same.' }
        ]
      },
      {
        id: 'a6l2', title: 'Where to start, and when to stop', blurb: 'Starting weights, the rate, and knowing when it’s done',
        steps: [
          { t: 'learn', h: 'A bad start',
            md: 'Start every weight at nought, and this network never learns. The loss sits at 0.25 for ever, and every answer is 0.5.\n\nThe two hidden neurons begin identical, so they get identical slopes and stay identical. Two neurons doing the same thing are no better than one, and one can’t do XOR.',
            code: AI2_NET + `
` + AI2_TRAIN + `
w = train([0.0] * 9, 50, 0.3)
print(round(loss(w), 2))
for x, y in data:
    print(x, round(forward(w, x), 2))` },
          { t: 'learn', h: 'Small, and different',
            md: 'The cure is to start each weight somewhere different. Real networks start from small random numbers, with a seed when the run has to be repeatable.\n\nThese two seeds start in different places and finish with different weights, as the first weight of each shows, and both bring the loss below 0.01. Many sets of weights fit the same data.\n\nNot every start works. Some leave a network this small stuck part of the way down, and the usual cure is to start again from another.',
            code: `import random
` + AI2_NET + `
` + AI2_TRAIN + `
for seed in [1, 3]:
    random.seed(seed)
    w = []
    for i in range(9):
        w.append(random.uniform(-1, 1))
    w = train(w, 400, 0.3)
    first = round(w[0], 2)
    print(seed, first, loss(w) < 0.01)` },
          { t: 'choice', q: 'Every weight of a network starts at 0.3. What happens when it’s trained on XOR?',
            opts: ['The hidden neurons stay identical, so it can’t learn it', 'It learns faster, because the weights agree', 'It learns, but needs twice as many laps', 'The loss rises without limit'], a: 0,
            why: 'It’s the same trap as all noughts. What matters is that the neurons start different from each other, not what the numbers are.' },
          { t: 'learn', h: 'The rate, again',
            md: 'Level 1 found that a rate can be too small or too big, and the same holds for nine weights. After 100 laps, a rate of 0.01 has barely started, 0.3 is well on the way, and 3 has thrown the weights so far that the loss is astronomical.\n\nWatching the loss is how you tell. Falling slowly: raise the rate. Rising, or jumping about: lower it.',
            code: AI2_NET + `
` + AI2_TRAIN + `
` + AI2_START + `
for rate in [0.01, 0.3, 3]:
    w = train(start[:], 100, rate)
    print(rate, loss(w) < 0.1, loss(w) > 1000)` },
          { t: 'choice', q: 'The loss goes 0.31, 0.47, 1.9, 22.4 over the first four laps. What should change?',
            opts: ['The rate should be lower', 'The rate should be higher', 'Training should run for more laps', 'The weights should start at nought'], a: 0,
            why: 'A loss that climbs means each step overshoots the bottom and lands higher up the other side. Smaller steps stop that.' },
          { t: 'fix', q: 'This network starts with every weight at nought, and never learns. Start weight number `i` at `0.1 * (i - 4)` instead, so that no two are the same.',
            starter: AI2_NET + `
` + AI2_TRAIN + `
w = [0.0] * 9
w = train(w, 300, 0.3)
` + AI2_ANSWERS,
            expect: '[0, 1, 1, 0]',
            must: [[/=\s*train\s*\(\s*w\s*,/, 'Keep the line that calls `train`. Only the starting weights need to change.']],
            mustNot: [[/\[\s*0(\.0)?\s*\]\s*\*\s*9/, 'The start is still nine noughts. Build the list from `0.1 * (i - 4)` for each `i`.']],
            nudge: 'A list of nine different numbers. A loop, or a list written in one line, will make it.',
            hint: '`w = [0.1 * (i - 4) for i in range(9)]`',
            sol: AI2_NET + `
` + AI2_TRAIN + `
w = [0.1 * (i - 4) for i in range(9)]
w = train(w, 300, 0.3)
` + AI2_ANSWERS },
          { t: 'code', q: 'Training for a fixed number of laps wastes time, or stops too soon. Train from `start` with a rate of 0.3 until the loss is below 0.01, counting the laps. Print the count, then the answers.',
            starter: AI2_NET + `
` + AI2_START + `
w = start[:]
laps = 0

print(laps)
` + AI2_ANSWERS,
            expect: '124\n[0, 1, 1, 0]',
            must: [[/while\s/, 'Use a `while` loop that carries on as long as the loss is 0.01 or more.']],
            nudge: 'A `while` loop with the loss in its condition. Each lap is one step of training, and one more on the count.',
            hint: '`while loss(w) >= 0.01:` with `g = slopes(w)`, `for i in range(len(w)): w[i] -= 0.3 * g[i]` and `laps += 1` inside.',
            sol: AI2_NET + `
` + AI2_START + `
w = start[:]
laps = 0
while loss(w) >= 0.01:
    g = slopes(w)
    for i in range(len(w)):
        w[i] -= 0.3 * g[i]
    laps += 1

print(laps)
` + AI2_ANSWERS }
        ]
      },
      {
        id: 'a6l3', title: 'Build: a network that learns', blurb: 'Three stages: a forward pass, a loss with slopes, and training', build: true,
        steps: [
          { t: 'learn', h: 'From nine numbers to XOR',
            md: 'This build writes the whole thing from a blank page: a network of two hidden neurons and one output, a loss, slopes for all nine weights, and the loop that trains it.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `forward`. The first hidden neuron uses weights 0, 1 and 2: `math.tanh(w[0] * a + w[1] * b + w[2])`. The second uses 3, 4 and 5 in the same way. The answer is `w[6]` times the first, plus `w[7]` times the second, plus `w[8]`.',
            starter: AI2_B_HEAD + `
def forward(w, x):
    a, b = x
    return 0

print(round(forward(start, [0, 1]), 2))
print(round(forward(start, [1, 1]), 2))
`,
            expect: '-0.39\n-0.16',
            must: [[/math\.tanh[\s\S]*math\.tanh/, 'Each hidden neuron squashes its total with `math.tanh`.'], [/w\[8\]/, 'The answer ends with the output’s own bias: add `w[8]`. It’s nought at the start, so leaving it out wouldn’t show until training.']],
            nudge: 'Two hidden values, each a squashed sum of three terms. Then one plain sum for the answer.',
            hint: '`h1 = math.tanh(w[0] * a + w[1] * b + w[2])`, `h2 = math.tanh(w[3] * a + w[4] * b + w[5])`, `return w[6] * h1 + w[7] * h2 + w[8]`.',
            sol: AI2_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `loss(w)`: the average, over the four rows of `data`, of the squared gap between the network’s answer and the right one. Then write `slopes(w)`, which nudges each weight by 0.001 in turn. Print the loss at `start` to 4 places, and the last slope to 2 places.',
            starter: AI2_B1 + `\n`,
            expect: '-0.39\n-0.16\n0.6131\n-1.03',
            must: [[/def\s+loss\s*\(/, 'Define `loss(w)`.'], [/def\s+slopes\s*\(/, 'Define `slopes(w)`.']],
            nudge: 'The loss is a loop over `data`. The slopes are a loop over the weights, each on a copy of the list.',
            hint: '`loss`: add up `(forward(w, x) - y) ** 2` for each `x, y`, and divide by `len(data)`. `slopes`: `base = loss(w)`, then for each `i` copy the list, add 0.001 to item `i`, and append `(loss(nudged) - base) / 0.001`. Then `print(round(loss(start), 4))` and `print(round(slopes(start)[8], 2))`.',
            sol: AI2_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Train it. Copy `start` into `w`, and take 300 steps with a rate of 0.3. Then print whether the loss is below 0.01, and a list of the network’s four answers, each rounded to a whole number.',
            starter: AI2_B2 + `\n`,
            expect: '-0.39\n-0.16\n0.6131\n-1.03\nTrue\n[0, 1, 1, 0]',
            must: [[/for\s[\s\S]*slopes\s*\(\s*w\s*\)/, 'Each of the 300 steps works out `slopes(w)`, then moves every weight against its slope.']],
            nudge: 'It’s the loop from Many weights at once, with this network’s loss behind it.',
            hint: '`w = start[:]`, then `for lap in range(300):` with `g = slopes(w)` and `for i in range(len(w)): w[i] -= 0.3 * g[i]`. Then `print(loss(w) < 0.01)` and `print([round(forward(w, x)) for x, y in data])`.',
            sol: AI2_B3,
            why: 'A network, a loss and a training loop, with nothing hidden. Every model you’ve heard of is this with more weights, more data, and the blame passed back instead of nudged.' }
        ]
      }
    ]
  },
  {
    id: 'a7', title: 'Longer context',
    lessons: [
      {
        id: 'a7l1', title: 'Two letters back', blurb: 'Looking further back makes better guesses',
        steps: [
          { t: 'learn', h: 'One letter isn’t much to go on',
            md: 'The model that invented names in Level 1 looked at one letter to guess the next. After an `a` it had to cover every case at once: the `a` in `ma`, in `na`, and at the start of a name.\n\nLook two letters back, and the guesses sharpen. In these names, `ma` is always followed by `n`. The table is built the same way, with two letters as its key. Each name gets two dots in front, so that its first letter has a context too.',
            code: AI2_NAMES + `
` + AI2_THREE + `
print(three["ma"])
print(three[".m"])
print(three[".."])` },
          { t: 'choice', q: 'Why does each name get two dots in front, not one?',
            opts: ['So the first letter has two symbols before it, like the rest', 'Because names have to be the same length', 'To mark where one name ends and the next begins', 'To make the table smaller and quicker to fill'], a: 0,
            why: 'The context is always two symbols. Padding the front means the model can also learn which letters names start with.' },
          { t: 'learn', h: 'Is it better? Measure',
            md: 'Sharper is a feeling. The loss from Level 1 turns it into a number: the average of minus the log of the chance the model gave to each real next letter. Lower is better.\n\nOn these names, one letter of context scores 1.11, and two letters score 0.72. The longer context wins clearly.',
            code: `import math
` + AI2_NAMES + `
` + AI2_TWO + `
` + AI2_THREE + `
` + AI2_SHARE + `
def average_loss(table, size):
    total = 0
    count = 0
    for name in names:
        text = ".." + name + "."
        for i in range(2, len(text)):
            row = table[text[i - size:i]]
            p = share(row, text[i])
            total += -math.log(p)
            count += 1
    return round(total / count, 2)

print(average_loss(two, 1))
print(average_loss(three, 2))` },
          { t: 'blank', q: 'Take the two symbols before position `i`, and the one at it', code: `ctx = text[i - ___:i]\nnxt = text[___]`, gaps: ['2', 'i'],
            opts: ['2', 'i', '1', 'i + 1'],
            why: 'A slice from `i - 2` up to `i` is the two symbols before position `i`. The symbol at `i` is the one to predict.' },
          { t: 'code', q: 'Build the table. For each name, with two dots in front and one after, count what follows each pair of symbols. Then print how many different contexts there are, and the row for the context in `ask`.',
            starter: AI2_NAMES + `
three = {}
for name in names:
    text = ".." + name + "."

ask = "an"
print(len(three))
print(three[ask])`,
            expect: "14\n{'n': 1, 'i': 1, '.': 2}",
            vary: { name: 'ask', cases: [['"ma"', "14\n{'n': 3}"], ['".m"', "14\n{'i': 1, 'a': 1}"]] },
            nudge: 'A loop over the positions from 2 to the end. At each, the context is the two symbols before it.',
            hint: '`for i in range(2, len(text)):` with `ctx = text[i - 2:i]`, `nxt = text[i]`, `if ctx not in three: three[ctx] = {}` and `three[ctx][nxt] = three[ctx].get(nxt, 0) + 1`.',
            sol: AI2_NAMES + `
` + AI2_THREE + `
ask = "an"
print(len(three))
print(three[ask])` },
          { t: 'code', q: 'Write `chance(name)`: the chance that this model writes exactly that name. Start at 1, and for each position multiply by the share the table gives the real next symbol, including the dot at the end. `share` is written for you.',
            starter: AI2_NAMES + `
` + AI2_THREE + `
` + AI2_SHARE + `
def chance(name):
    text = ".." + name + "."
    p = 1

    return p

tries = ["nina", "mina"]
for name in tries:
    print(name, round(chance(name), 3))`,
            expect: 'nina 0.031\nmina 0.042',
            vary: { name: 'tries', cases: [['["anna"]', 'anna 0.023'], ['["aman", "amin"]', 'aman 0.042\namin 0.037']] },
            nudge: 'One row of the table for each position. `share(row, symbol)` is that symbol’s count over the row’s total.',
            hint: 'Inside `chance`: `for i in range(2, len(text)):` with `row = three[text[i - 2:i]]` and `p *= share(row, text[i])`.',
            sol: AI2_NAMES + `
` + AI2_THREE + `
` + AI2_SHARE + `
def chance(name):
    text = ".." + name + "."
    p = 1
    for i in range(2, len(text)):
        row = three[text[i - 2:i]]
        p *= share(row, text[i])
    return p

tries = ["nina", "mina"]
for name in tries:
    print(name, round(chance(name), 3))`,
            why: 'A language model gives every piece of text a chance, by multiplying the chances of its tokens one at a time. That’s all a “likely” sentence means.' }
        ]
      },
      {
        id: 'a7l2', title: 'The table explodes', blurb: 'Why counting can’t scale, and what to do about a context never seen',
        steps: [
          { t: 'learn', h: 'Count the rows',
            md: 'If two letters back beat one, why not ten? Because the table needs a row for every possible context, and the number of contexts multiplies with each step back.\n\nWith 27 symbols, six letters of context is nearly 400 million rows. A real model has tens or hundreds of thousands of tokens and looks back thousands of them. No table could hold that, and no amount of text could fill it.',
            code: `for size in range(1, 7):
    print(size, 27 ** size)` },
          { t: 'choice', q: 'A model has 50,000 tokens. How many rows would a table need for a context of just 3 tokens?',
            opts: ['125 trillion: 50,000 times itself, three times over', '150,000: three lots of 50,000', '50,003: one row for each token, plus three', '50,000: one row for each token'], a: 0,
            why: 'Every combination of three tokens is a context of its own. Almost none of them will ever appear in the text the model learns from.' },
          { t: 'learn', h: 'Never seen it',
            md: 'Even this tiny table has holes. There are 5 symbols, so 25 possible pairs, and the names only use 14 of them. Ask about `mm`, and there’s no row at all.\n\nA model that falls over at anything new isn’t much of a model. The old fix is to back off: when the long context has never been seen, use a shorter one.',
            code: AI2_NAMES + `
` + AI2_THREE + `
print(len(three), "of", 5 ** 2)
print("ma" in three)
print("mm" in three)` },
          { t: 'learn', h: 'The trouble with backing off',
            md: 'Backing off works, and it’s crude. The model knows nothing about `mm`, so it answers as if it had only seen `m`.\n\nBut it does know something useful: `m` and `n` behave alike in these names, and so do `a` and `i`. A table can’t use that, because to a table every symbol is a separate label. The next lesson gives symbols numbers that can be alike.' },
          { t: 'code', q: 'Which pairs never appear? Build a list of every pair of symbols from `vocab`, in order, that isn’t a key of `three`. Print how many there are, then the list.',
            starter: AI2_NAMES + `
` + AI2_THREE + `
vocab = [".", "a", "i", "m", "n"]
unseen = []

print(len(unseen))
print(unseen)`,
            expect: "11\n['a.', 'aa', 'ai', 'i.', 'ia', 'ii', 'm.', 'mm', 'mn', 'n.', 'nm']",
            vary: { name: 'vocab', cases: [['["a", "n"]', "1\n['aa']"], ['["m", "i", "."]', "4\n['mm', 'm.', 'ii', 'i.']"]] },
            nudge: 'Two loops over `vocab`, one inside the other, joining a symbol from each.',
            hint: '`for a in vocab:` with `for b in vocab:` inside, and `if a + b not in three: unseen.append(a + b)`.',
            sol: AI2_NAMES + `
` + AI2_THREE + `
vocab = [".", "a", "i", "m", "n"]
unseen = []
for a in vocab:
    for b in vocab:
        if a + b not in three:
            unseen.append(a + b)

print(len(unseen))
print(unseen)` },
          { t: 'code', q: 'Write `chances(ctx)` with a back-off. Use the row for the two-symbol context if `three` has one. If not, use the row in `two` for its last symbol. Return each symbol’s share of the row, rounded to 2 places.',
            starter: AI2_NAMES + `
` + AI2_TWO + `
` + AI2_THREE + `
def chances(ctx):
    row = {}
    out = {}

    return out

asks = ["ma", "mm"]
for ctx in asks:
    print(chances(ctx))`,
            expect: "{'n': 1.0}\n{'i': 0.5, 'a': 0.5}",
            vary: { name: 'asks', cases: [['["an", "mn"]', "{'n': 0.25, 'i': 0.25, '.': 0.5}\n{'a': 0.4, 'n': 0.1, 'i': 0.2, '.': 0.3}"], ['["aa"]', "{'.': 0.3, 'm': 0.3, 'n': 0.4}"]] },
            nudge: 'First choose the row: the long context if it’s there, the short one if not. Then turn its counts into shares.',
            hint: '`if ctx in three: row = three[ctx]`, `else: row = two[ctx[1]]`. Then `total = sum(row.values())` and `for k in row: out[k] = round(row[k] / total, 2)`.',
            sol: AI2_NAMES + `
` + AI2_TWO + `
` + AI2_THREE + `
def chances(ctx):
    if ctx in three:
        row = three[ctx]
    else:
        row = two[ctx[1]]
    out = {}
    total = sum(row.values())
    for k in row:
        out[k] = round(row[k] / total, 2)
    return out

asks = ["ma", "mm"]
for ctx in asks:
    print(chances(ctx))` }
        ]
      },
      {
        id: 'a7l3', title: 'Contexts as vectors', blurb: 'Give symbols numbers that can be alike, and unseen contexts stop being a problem',
        steps: [
          { t: 'learn', h: 'Symbols that can be alike',
            md: 'Level 1 gave each word a list of numbers, and found that similar words pointed the same way. Do the same for symbols. Here the vowels `a` and `i` get similar vectors, and so do the consonants `m` and `n`.\n\nA context is now a list of numbers too: its two symbols’ vectors, joined end to end. Two contexts made of similar symbols come out as similar lists, whether or not either was ever seen.',
            code: AI2_VEC + `
print(vec["m"] + vec["a"])
print(vec["n"] + vec["a"])
print(vec["m"] + vec["m"])` },
          { t: 'learn', h: 'From a context to a guess',
            md: 'Each symbol that might come next has a row of four weights. Its score is the context’s list times that row, added up: a dot product. Softmax turns the five scores into chances, as it did in Level 1.\n\nNo table is consulted. `ma` gives a consonant or the end. `mm`, which no name contains, gives a vowel, because it looks like the contexts that do.',
            code: `import math

` + AI2_VEC + `
` + AI2_DOT + `
` + AI2_SOFT + `
for ctx in ["ma", "mm"]:
    v = vec[ctx[0]] + vec[ctx[1]]
    scores = [dot(v, out[s]) for s in vocab]
    chances = softmax(scores)
    print(ctx, [round(c, 2) for c in chances])` },
          { t: 'choice', q: 'The model has never seen the context `mm`. Why can it still make a sensible guess?',
            opts: ['Its vector is near those of contexts it has seen, so it scores like them', 'It backs off to the shorter context `m` instead', 'It picks a symbol at random from the ones it knows', 'It looks `mm` up in a bigger table kept for rare cases'], a: 0,
            why: 'Nothing is looked up. The same sums run on any context, and similar numbers in give similar numbers out. That’s what lets a model cope with text it has never met.' },
          { t: 'learn', h: 'Who chose the numbers?',
            md: 'Here, a person did, to make the mechanism easy to see. In a real model nobody does. The vectors and the weights start as small random numbers, and training moves them all downhill together, exactly as unit 6 moved nine.\n\nSymbols that behave alike end up with similar vectors because that lowers the loss, not because anyone said so. Early neural language models worked this way: look up a vector for each symbol of the context, join them, and score every symbol that might come next.' },
          { t: 'code', q: 'Write `context_vector(ctx)`, which joins the vectors of a context’s two symbols into one list of four numbers.',
            starter: AI2_VEC + `
def context_vector(ctx):
    return []

asks = ["ma", "an"]
for ctx in asks:
    print(context_vector(ctx))`,
            expect: '[-0.8, 0.5, 1.0, 0.2]\n[1.0, 0.2, -0.7, 0.6]',
            vary: { name: 'asks', cases: [['["mm"]', '[-0.8, 0.5, -0.8, 0.5]'], ['[".n", "na"]', '[0.0, 0.0, -0.7, 0.6]\n[-0.7, 0.6, 1.0, 0.2]']] },
            nudge: 'Adding two lists in Python joins them end to end.',
            hint: '`return vec[ctx[0]] + vec[ctx[1]]`',
            sol: AI2_VEC + `
def context_vector(ctx):
    return vec[ctx[0]] + vec[ctx[1]]

asks = ["ma", "an"]
for ctx in asks:
    print(context_vector(ctx))` },
          { t: 'code', q: 'Write `guess(ctx)`, which returns the most likely next symbol. Join the context’s vectors, score every symbol in `vocab` with `dot`, and return the symbol with the highest score.',
            starter: `import math

` + AI2_VEC + `
` + AI2_DOT + `
def guess(ctx):
    return ""

asks = ["ma", "mm", "an"]
for ctx in asks:
    print(ctx, guess(ctx))`,
            expect: 'ma n\nmm a\nan a',
            vary: { name: 'asks', cases: [['["na", "nn"]', 'na n\nnn a'], ['[".m", "ni", "in"]', '.m a\nni n\nin a']] },
            nudge: 'Softmax keeps the order of the scores, so the highest score is the most likely symbol. You only need to find it.',
            hint: '`v = vec[ctx[0]] + vec[ctx[1]]`, then keep the best: `best = vocab[0]`, and for each `s` in `vocab`, `if dot(v, out[s]) > dot(v, out[best]): best = s`. Return `best`.',
            sol: `import math

` + AI2_VEC + `
` + AI2_DOT + `
def guess(ctx):
    v = vec[ctx[0]] + vec[ctx[1]]
    best = vocab[0]
    for s in vocab:
        if dot(v, out[s]) > dot(v, out[best]):
            best = s
    return best

asks = ["ma", "mm", "an"]
for ctx in asks:
    print(ctx, guess(ctx))` }
        ]
      }
    ]
  },
  {
    id: 'a8', title: 'Attention in miniature',
    lessons: [
      {
        id: 'a8l1', title: 'Not every word matters equally', blurb: 'A weighted mix of what came before',
        steps: [
          { t: 'learn', h: 'Which earlier words?',
            md: 'Joining vectors end to end only works for a short, fixed context. For a long one, a model needs a way to boil everything so far down to one vector.\n\nA plain average would do it, and would treat every earlier word alike. But to make sense of “bank” in “the river bank”, the word “river” matters far more than “the”. So take a weighted average, with weights that add up to 1.',
            code: AI2_MIX(AI2_MIX_BODY) + `
pair = [[2.0, 4.0], [6.0, 0.0]]
print(mix(pair, [0.5, 0.5]))
print(mix(pair, [1.0, 0.0]))` },
          { t: 'choice', q: 'Three vectors are mixed with weights 0.1, 0.8 and 0.1. What is the result closest to?',
            opts: ['The second vector', 'The plain average of the three', 'The first vector', 'The longest vector'], a: 0,
            why: 'The weights say how much of each to take. With 0.8 on the second, the mix is mostly that one, shaded a little by the others.' },
          { t: 'learn', h: 'The same word, two meanings',
            md: 'Give “bank” a vector that sits on the fence, and let its neighbours decide. Mixed mostly with “river”, it leans one way. Mixed mostly with “money”, it leans the other.\n\nThis is what attention is for: each word’s vector is rebuilt from the words around it, so the same word comes out differently in different sentences.',
            code: AI2_MIX(AI2_MIX_BODY) + `
` + AI2_WORDS + `
` + AI2_SHOW + `
weights = [0.1, 0.8, 0.1]
for other in ["river", "money"]:
    words = ["the", other, "bank"]
    vectors = [value[w] for w in words]
    show(mix(vectors, weights))` },
          { t: 'blank', q: 'Add each vector’s share to the total', code: `for v, w in zip(vectors, weights):\n    for i in range(len(v)):\n        out[___] += v[i] * ___`, gaps: ['i', 'w'],
            opts: ['i', 'w', 'v', '0'],
            why: 'Position `i` of the result collects position `i` of every vector, each multiplied by that vector’s weight.' },
          { t: 'code', q: 'Write the body of `mix`. For each vector and its weight, add the vector’s numbers, times the weight, to the matching positions of `out`.',
            starter: AI2_MIX(`
`) + `
` + AI2_SHOW + `
vectors = [[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]
weights = [0.5, 0.25, 0.25]
show(mix(vectors, weights))`,
            expect: '[0.75, 0.5]',
            vary: { name: 'weights', cases: [['[1.0, 0.0, 0.0]', '[1.0, 0.0]'], ['[0.2, 0.2, 0.6]', '[0.8, 0.8]']] },
            nudge: 'Two loops: one over the vectors with their weights, and one over the positions inside a vector.',
            hint: '`for v, w in zip(vectors, weights):` with `for i in range(len(v)): out[i] += v[i] * w` inside.',
            sol: AI2_MIX(AI2_MIX_BODY) + `
` + AI2_SHOW + `
vectors = [[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]
weights = [0.5, 0.25, 0.25]
show(mix(vectors, weights))` },
          { t: 'code', q: 'Rebuild “bank” in two sentences. For each list of words, mix their `value` vectors with the weights given, and `show` the result.',
            starter: AI2_MIX(AI2_MIX_BODY) + `
` + AI2_WORDS + `
` + AI2_SHOW + `
weights = [0.1, 0.8, 0.1]
first = ["the", "river", "bank"]
second = ["the", "money", "bank"]
`,
            expect: '[0.73, -0.21]\n[-0.63, 0.51]',
            vary: { name: 'weights', cases: [['[0.4, 0.2, 0.4]', '[0.22, 0.06]\n[-0.12, 0.24]'], ['[0.2, 0.6, 0.2]', '[0.56, -0.12]\n[-0.46, 0.42]']] },
            nudge: '`mix` wants a list of vectors. Build one from each list of words by looking each word up in `value`.',
            hint: '`for words in [first, second]:` with `vectors = [value[w] for w in words]` and `show(mix(vectors, weights))`.',
            sol: AI2_MIX(AI2_MIX_BODY) + `
` + AI2_WORDS + `
` + AI2_SHOW + `
weights = [0.1, 0.8, 0.1]
first = ["the", "river", "bank"]
second = ["the", "money", "bank"]
for words in [first, second]:
    vectors = [value[w] for w in words]
    show(mix(vectors, weights))` }
        ]
      },
      {
        id: 'a8l2', title: 'Queries and keys', blurb: 'Where the weights come from',
        steps: [
          { t: 'learn', h: 'Asking, and answering',
            md: 'In the last lesson the weights were handed over. A model has to work them out, for every word, in every sentence.\n\nSo each word gets two more vectors. Its query says what it’s looking for. Its key says what it has to offer. The score between two words is the dot product of one’s query and the other’s key: large when they point the same way.\n\nHere “bank” is asking, and “river” scores far above the rest.',
            code: AI2_KEYS + `
` + AI2_DOT + `
for w in ["the", "river", "bank"]:
    print(w, round(dot(query, key[w]), 2))` },
          { t: 'learn', h: 'Scores into weights',
            md: 'Scores can be any size, and weights have to add up to 1. That’s the job softmax did for chances in Level 1, and it does the same here.\n\nSoftmax also sharpens. A score a little higher than the others takes most of the weight, which is how attention picks out one or two words from a long sentence.',
            code: `import math

` + AI2_KEYS + `
` + AI2_DOT + `
` + AI2_SOFT + `
` + AI2_SHOW + `
words = ["the", "river", "bank"]
keys = [key[w] for w in words]
scores = [dot(query, k) for k in keys]
show(softmax(scores))` },
          { t: 'choice', q: 'Two earlier words have exactly the same score. What weights does softmax give them?',
            opts: ['Half each', 'All the weight to the first', 'All the weight to the last', 'Nought each'], a: 0,
            why: 'Equal scores mean equal weights, and weights add up to 1. With nothing to choose between them, attention falls back to a plain average.' },
          { t: 'learn', h: 'Three vectors for every word',
            md: 'So a word has three vectors in attention. Its query asks. Its key is what other words’ queries are compared with. Its value is what gets mixed in when it’s chosen.\n\nNone of them is written by hand in a real model. All three are worked out from the word’s embedding by weights that training finds. Real models also divide the scores by a constant before the softmax, to keep them a sensible size, and run several rounds of attention side by side. The mechanism is the one on this page.' },
          { t: 'choice', q: 'In attention, what is a word’s key for?',
            opts: ['Other words’ queries are compared with it, to weigh this word', 'It’s what gets mixed into the result for this word', 'It says what this word is looking for in the others', 'It unlocks the word’s embedding so it can be read'], a: 0,
            why: 'Query against key gives the score. The value is what’s mixed, and the query is the asking side.' },
          { t: 'code', q: 'Write `attention_weights(words)`. Score each word by the dot product of `query` and its key, and return the softmax of the scores.',
            starter: `import math

` + AI2_KEYS + `
` + AI2_DOT + `
` + AI2_SOFT + `
` + AI2_SHOW + `
def attention_weights(words):
    return []

words = ["the", "river", "bank"]
show(attention_weights(words))`,
            expect: '[0.1, 0.78, 0.12]',
            vary: { name: 'words', cases: [['["the", "bank"]', '[0.44, 0.56]'], ['["the", "muddy", "river", "bank"]', '[0.08, 0.18, 0.64, 0.1]']] },
            nudge: 'Two steps: a list of scores, then softmax.',
            hint: '`keys = [key[w] for w in words]`, `scores = [dot(query, k) for k in keys]`, then `return softmax(scores)`.',
            sol: `import math

` + AI2_KEYS + `
` + AI2_DOT + `
` + AI2_SOFT + `
` + AI2_SHOW + `
def attention_weights(words):
    keys = [key[w] for w in words]
    scores = [dot(query, k) for k in keys]
    return softmax(scores)

words = ["the", "river", "bank"]
show(attention_weights(words))` },
          { t: 'code', q: 'Softmax sharpens. For each list of scores in `tests`, `show` its softmax.',
            starter: `import math

` + AI2_SOFT + `
` + AI2_SHOW + `
tests = [[1, 1], [3, 1], [2, 0, 0]]
`,
            expect: '[0.5, 0.5]\n[0.88, 0.12]\n[0.79, 0.11, 0.11]',
            vary: { name: 'tests', cases: [['[[0, 0, 0, 0]]', '[0.25, 0.25, 0.25, 0.25]'], ['[[5, 1], [1, 2, 3]]', '[0.98, 0.02]\n[0.09, 0.24, 0.67]']] },
            nudge: 'A loop over `tests`, with one line inside it.',
            hint: '`for scores in tests:` with `show(softmax(scores))` inside.',
            sol: `import math

` + AI2_SOFT + `
` + AI2_SHOW + `
tests = [[1, 1], [3, 1], [2, 0, 0]]
for scores in tests:
    show(softmax(scores))`,
            why: 'A gap of 2 between two scores turns into 88 per cent against 12. Attention doesn’t share out its weight evenly unless the scores are level.' }
        ]
      },
      {
        id: 'a8l3', title: 'Build: attention from scratch', blurb: 'Three stages: score the words, weigh them, and mix', build: true,
        steps: [
          { t: 'learn', h: 'The mechanism behind the name',
            md: 'The models in the news are called transformers, and attention is the part that made them work. This build writes it out for one word of one sentence: “bank”, at the end of “the muddy river bank”.\n\n`dot`, `softmax` and `mix` are the ones you’ve written, and `show` prints a list with its numbers rounded. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Score every word of the sentence against the query: for each word, append the dot product of `query` and that word’s key to `scores`. Then `show` the scores.',
            starter: AI2_A0,
            expect: '[0.11, 0.94, 2.19, 0.35]',
            must: [[/dot\s*\(\s*query/, 'Each score is `dot(query, key[w])`.']],
            nudge: 'A loop over `words`, one score for each.',
            hint: '`for w in words: scores.append(dot(query, key[w]))`, then `show(scores)`.',
            sol: AI2_A1 },
          { t: 'code', carry: true, q: 'Stage 2. Turn the scores into weights with `softmax`, and `show` the weights.',
            starter: AI2_A1 + `\n`,
            expect: '[0.11, 0.94, 2.19, 0.35]\n[0.08, 0.18, 0.64, 0.1]',
            must: [[/softmax\s*\(\s*scores\s*\)/, 'The weights are `softmax(scores)`.']],
            nudge: 'One call does it. The weights should add up to 1.',
            hint: '`weights = softmax(scores)` and `show(weights)`.',
            sol: AI2_A2 },
          { t: 'code', carry: true, q: 'Stage 3. Put it together as `attend(words, query)`, which scores the words, weighs them, and returns the mix of their `value` vectors. `show` what it returns for this sentence, then for `["the", "money", "bank"]`.',
            starter: AI2_A2 + `\n`,
            expect: '[0.11, 0.94, 2.19, 0.35]\n[0.08, 0.18, 0.64, 0.1]\n[0.71, -0.25]\n[-0.61, 0.5]',
            must: [[/def\s+attend\s*\(/, 'Define `attend(words, query)`.'], [/mix\s*\(/, 'The last step of `attend` is `mix`, with the words’ `value` vectors and the weights.']],
            nudge: 'Inside the function: the scores, the weights, then the mix.',
            hint: 'In `attend`: `scores = [dot(query, key[w]) for w in words]`, `weights = softmax(scores)`, `vectors = [value[w] for w in words]`, `return mix(vectors, weights)`. Then `show(attend(words, query))`, and the same for the second sentence.',
            sol: AI2_A3,
            why: 'That completes Level 2. A network with layers, a loop that trains it, a context longer than a table could hold, and attention to choose what matters in it. Level 3 puts the pieces together into the shape real models have.' }
        ]
      }
    ]
  }
);
