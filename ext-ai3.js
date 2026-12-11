/* AI from scratch, Level 3, first half (units a9 and a10): a tokeniser that learns its own pieces of words, positions and the context window,
   causal self-attention, residual connections, and a tiny transformer that predicts the next token.
   The second half (a11 and a12) is in ext-ai3b.js. The same rules as Level 2 (ext-ai2.js): plain Python, exact outputs, nothing random,
   no rounding of a value that sits exactly on a half, and no line of code over 46 characters. Check with: python3 check-py.py ai */
var AI3_SING = `text = "sing singing singer ring ringing"
`;
var AI3_PAIRS = `def count_pairs(tokens):
    counts = {}
    for a, b in zip(tokens, tokens[1:]):
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts
`;
var AI3_TOP = `def top_pair(counts):
    best = None
    most = 0
    for pair in counts:
        if counts[pair] > most:
            best = pair
            most = counts[pair]
    return best
`;
var AI3_MERGE = `def merge(tokens, pair):
    out = []
    i = 0
    while i < len(tokens):
        if tokens[i:i + 2] == list(pair):
            out.append(pair[0] + pair[1])
            i += 2
        else:
            out.append(tokens[i])
            i += 1
    return out
`;
var AI3_TRAIN = `def train(text, rounds):
    tokens = list(text)
    merges = []
    for n in range(rounds):
        pair = top_pair(count_pairs(tokens))
        merges.append(pair)
        tokens = merge(tokens, pair)
    return merges
`;
var AI3_ENCODE = `def encode(text, merges):
    tokens = list(text)
    for pair in merges:
        tokens = merge(tokens, pair)
    return tokens
`;
var AI3_TOOLS = AI3_PAIRS + `
` + AI3_TOP + `
` + AI3_MERGE;
var AI3_SHOW = AI2_SHOW;
/* a9l3: positions */
var AI3_BITES = `vec = {
    "dog": [0.8, 0.3], "man": [0.2, 0.9],
    "bites": [0.5, 0.5],
}
`;
var AI3_POS = `pos = [[0.0, 0.0], [0.1, -0.1], [0.2, -0.2]]
`;
var AI3_EMBED = (body) => `def embed(words):
    out = []
` + body + `    return out
`;
var AI3_EMBED_BODY = `    for i in range(len(words)):
        v = vec[words[i]]
        p = pos[i]
        out.append([v[0] + p[0], v[1] + p[1]])
`;
var AI3_CHAT = `chat = ("my name is sam . what is two plus "
        "two ? four . and three plus three "
        "? six . what is my name ?").split()
`;
/* a10: every word asks. The keys and values are Level 2's (ext-ai2.js, a8), and now each word has a query of its own */
var AI3_QKV = `value = {
    "the": [0.1, 0.1], "muddy": [0.7, -0.5],
    "river": [0.9, -0.3], "bank": [0.0, 0.2],
    "money": [-0.8, 0.6],
}
key = {
    "the": [0.0, 0.1], "muddy": [0.6, 0.2],
    "river": [1.0, 0.9], "money": [0.9, 1.0],
    "bank": [0.2, 0.1],
}
query = {
    "the": [0.1, 0.1], "muddy": [0.4, 0.1],
    "river": [0.9, 0.2], "money": [0.2, 0.9],
    "bank": [1.2, 1.1],
}
`;
/* the helpers are Level 2's, word for word (ext-ai2.js runs first) */
var AI3_DOT = AI2_DOT, AI3_SOFT = AI2_SOFT, AI3_MIX = AI2_MIX(AI2_MIX_BODY);
var AI3_ATT_HEAD = `import math

` + AI3_QKV + `
` + AI3_DOT + `
` + AI3_SOFT + `
` + AI3_SHOW;
var AI3_CAUSAL = (body) => `def causal(words):
    rows = []
` + body + `    return rows
`;
var AI3_CAUSAL_BODY = `    for i in range(len(words)):
        seen = words[:i + 1]
        q = query[words[i]]
        keys = [key[w] for w in seen]
        scores = [dot(q, k) for k in keys]
        rows.append(softmax(scores))
`;
var AI3_EXAMPLES = (body) => `def examples(tokens):
    out = []
` + body + `    return out
`;
var AI3_EXAMPLES_BODY = `    for i in range(1, len(tokens)):
        out.append((tokens[:i], tokens[i]))
`;
var AI3_ATTEND = `def attend(words):
    q = query[words[-1]]
    scores = [dot(q, key[w]) for w in words]
    vectors = [value[w] for w in words]
    return mix(vectors, softmax(scores))
`;
var AI3_ADD = `def add(a, b):
    return [x + y for x, y in zip(a, b)]
`;
var AI3_RES_HEAD = AI3_ATT_HEAD + `
` + AI3_MIX + `
` + AI3_ATTEND;
var AI3_COUNT = `def count(vocab, d, blocks, window):
    embed = vocab * d + window * d
    attention = 4 * d * d
    feed = 8 * d * d
    return embed + blocks * (attention + feed)
`;
/* a10l3: the tiny transformer, stage by stage */
var AI3_T_HEAD = `import math

vocab = ["the", "river", "money", "bank",
         "flooded", "closed"]
emb = {
    "the": [0.1, 0.1], "money": [-0.8, 0.6],
    "river": [0.9, -0.3], "bank": [0.0, 0.2],
}
pos = [[0.0, 0.0], [0.0, 0.1], [0.1, 0.0]]
key = {
    "the": [0.0, 0.1], "bank": [0.2, 0.1],
    "river": [1.0, 0.9], "money": [0.9, 1.0],
}
query = [1.2, 1.1]
out = [[0.2, 0.2], [0.3, 0.0], [-0.3, 0.3],
       [0.0, 0.3], [3.0, -1.8], [-2.7, 2.7]]

` + AI3_DOT + `
` + AI3_SOFT + `
` + AI3_MIX + `
` + AI3_ADD + `
` + AI3_SHOW + `
words = ["the", "river", "bank"]
`;
var AI3_T1 = AI3_T_HEAD + `
def embed(words):
    vectors = []
    for i in range(len(words)):
        v = add(emb[words[i]], pos[i])
        vectors.append(v)
    return vectors

for v in embed(words):
    show(v)
`;
var AI3_T2 = AI3_T1 + `
def block(words, vectors):
    keys = [key[w] for w in words]
    scores = [dot(query, k) for k in keys]
    weights = softmax(scores)
    mixed = mix(vectors, weights)
    return add(vectors[-1], mixed)

show(block(words, embed(words)))
`;
var AI3_T3 = AI3_T2 + `
def predict(words):
    x = block(words, embed(words))
    scores = [dot(x, row) for row in out]
    chances = softmax(scores)
    best = 0
    for i in range(len(vocab)):
        if chances[i] > chances[best]:
            best = i
    return vocab[best]

print(predict(words))
print(predict(["the", "money", "bank"]))
`;

COURSE_AI.units.push(
  {
    id: 'a9', title: 'Tokens, properly',
    lessons: [
      {
        id: 'a9l1', title: 'Pieces of words', blurb: 'How a tokeniser finds its tokens in a text',
        steps: [
          { t: 'learn', h: 'Glue the commonest pair',
            md: 'Level 1 said that real models use pieces of words as their tokens. Here is how the pieces are found.\n\nStart with single letters. Count every pair of neighbours. The pair seen most often becomes a new token of its own. In this text, `i` followed by `n` turns up seven times, and so does `n` followed by `g`.\n\nA pair in round brackets is a tuple, and a tuple can be a dictionary key.',
            code: AI3_SING + `
` + AI3_PAIRS + `
tokens = list(text)
counts = count_pairs(tokens)
print(len(tokens), "tokens")
print(counts[("i", "n")])
print(counts[("n", "g")])
print(counts[("s", "i")])` },
          { t: 'choice', q: 'Two pairs are seen 7 times each, and this tokeniser keeps the first of them it counted. What does it do next?',
            opts: ['Makes `in` a token, and replaces every `i` followed by `n` with it', 'Makes `in` and `ng` tokens at the same time', 'Makes `sing` a token straight away', 'Stops, because there’s a tie'], a: 0,
            why: 'One merge at a time. After it, the counts change, because some of the old pairs no longer exist.' },
          { t: 'learn', h: 'Merge, and count again',
            md: '`merge` walks along the list. Where it finds the pair, it writes one joined token and skips two places. Everywhere else it copies one token across.\n\nThe second merge here joins `in` to `g`, and `in` only exists because of the first. That’s how pieces grow: `in`, then `ing`. The same text is now 18 tokens, not 32.\n\nThis is called byte-pair encoding, and the tokenisers of many well-known models are a version of it.',
            code: AI3_SING + `
` + AI3_MERGE + `
tokens = list(text)
tokens = merge(tokens, ("i", "n"))
print(len(tokens), tokens[:5])
tokens = merge(tokens, ("in", "g"))
print(len(tokens), tokens[:5])` },
          { t: 'blank', q: 'How far does `merge` move on after each kind of step?', code: `if tokens[i:i + 2] == list(pair):\n    out.append(pair[0] + pair[1])\n    i += ___\nelse:\n    out.append(tokens[i])\n    i += ___`, gaps: ['2', '1'],
            opts: ['2', '1', '0', 'i'],
            why: 'A merged pair uses up two tokens of the old list. Anything else uses up one.' },
          { t: 'code', q: 'Write the body of `count_pairs`. For every token and the one after it, add 1 to that pair’s count. Use a tuple, `(a, b)`, as the key.',
            starter: `def count_pairs(tokens):
    counts = {}

    return counts

text = "banana bandana"
counts = count_pairs(list(text))
print(len(counts))
print(counts.get(("a", "n"), 0))`,
            expect: '7\n4',
            vary: { name: 'text', cases: [['"banana"', '3\n2'], ['"sing singing"', '6\n0']] },
            nudge: '`zip(tokens, tokens[1:])` hands over each token with its neighbour.',
            hint: '`for a, b in zip(tokens, tokens[1:]):` with `pair = (a, b)` and `counts[pair] = counts.get(pair, 0) + 1` inside.',
            sol: AI3_PAIRS + `
text = "banana bandana"
counts = count_pairs(list(text))
print(len(counts))
print(counts.get(("a", "n"), 0))` },
          { t: 'code', q: 'Write the body of `top_pair`, which returns the pair with the highest count. When two pairs tie, keep the one that was counted first.',
            starter: AI3_PAIRS + `
def top_pair(counts):
    best = None
    most = 0

    return best

text = "banana bandana"
print(top_pair(count_pairs(list(text))))`,
            expect: "('a', 'n')",
            vary: { name: 'text', cases: [['"go going gone"', "('g', 'o')"], ['"tea time"', "('t', 'e')"]] },
            nudge: 'Go through the pairs, remembering the best so far and its count. Only a higher count replaces it.',
            hint: '`for pair in counts:` with `if counts[pair] > most:` then `best = pair` and `most = counts[pair]`.',
            sol: AI3_PAIRS + `
` + AI3_TOP + `
text = "banana bandana"
print(top_pair(count_pairs(list(text))))`,
            why: 'Using `>` and not `>=` is what makes the first pair win a tie. A tokeniser has to break ties the same way every time, or two runs on the same text would disagree.' }
        ]
      },
      {
        id: 'a9l2', title: 'A tokeniser of your own', blurb: 'Learn the merges once, then use them on any text',
        steps: [
          { t: 'learn', h: 'Training is a loop',
            md: 'Training a tokeniser is the last lesson in a loop: count the pairs, merge the commonest, and write down which pair it was. Do that as many times as you want new tokens.\n\nThe list of merges, in order, is the whole tokeniser. Three rounds on this text find `in`, then `ing`, then `sing`.',
            code: AI3_SING + `
` + AI3_TOOLS + `
` + AI3_TRAIN + `
print(train(text, 3))` },
          { t: 'learn', h: 'Text it has never seen',
            md: 'To encode new text, split it into letters and apply the same merges in the same order.\n\n“ringer” and “wing” were never in the training text, and they still come out as pieces the tokeniser knows, with single letters filling the gaps. Nothing is ever unknown. Many real tokenisers start from the 256 possible bytes, not from letters, so that any text at all can be encoded.',
            code: AI3_SING + `
` + AI3_TOOLS + `
` + AI3_TRAIN + `
` + AI3_ENCODE + `
merges = train(text, 3)
for word in ["singing", "ringer", "wing"]:
    print(encode(word, merges))` },
          { t: 'choice', q: 'Why must the merges be applied in the order they were learned?',
            opts: ['Later merges are built from the tokens that earlier ones made', 'The commonest letters have to come first', 'Python lists can only be read forwards', 'It makes no difference, but it’s tidier'], a: 0,
            why: '`ing` is made by joining `in` and `g`. Until the first merge has made `in`, there’s nothing for the second to find.' },
          { t: 'learn', h: 'Ids, and back again',
            md: 'The vocabulary is every single letter, plus one new token for each merge. A token’s id is its place in that list, and ids are all the model ever sees.\n\nDecoding is the easy direction: look each id up, and join the pieces. Nothing is lost on the way there and back.',
            code: AI3_SING + `
` + AI3_TOOLS + `
` + AI3_TRAIN + `
` + AI3_ENCODE + `
merges = train(text, 3)
vocab = sorted(set(text))
for a, b in merges:
    vocab.append(a + b)
print(len(vocab), vocab[-3:])

tokens = encode("singing ringer", merges)
ids = [vocab.index(t) for t in tokens]
print(ids)
print("".join([vocab[i] for i in ids]))` },
          { t: 'choice', q: 'A tokeniser starts from 256 single bytes and learns 50,000 merges. How many tokens are in its vocabulary?',
            opts: ['50,256', '50,000', '256', '12,800,000'], a: 0,
            why: 'One token for each starting byte, and one more for each merge. The tokeniser of GPT-2 is exactly this, plus one special token that marks the end of a text: 50,257.' },
          { t: 'code', q: 'Write the body of `train`. Each round, find the top pair in the current tokens, add it to `merges`, and merge it.',
            starter: AI3_TOOLS + `
def train(text, rounds):
    tokens = list(text)
    merges = []

    return merges

rounds = 3
print(train("banana bandana", rounds))`,
            expect: "[('a', 'n'), ('b', 'an'), ('an', 'a')]",
            vary: { name: 'rounds', cases: [['1', "[('a', 'n')]"], ['2', "[('a', 'n'), ('b', 'an')]"]] },
            nudge: 'Three lines inside a loop, and the last of them replaces `tokens`, so that the next round counts the new list.',
            hint: '`for n in range(rounds):` with `pair = top_pair(count_pairs(tokens))`, `merges.append(pair)` and `tokens = merge(tokens, pair)`.',
            sol: AI3_TOOLS + `
` + AI3_TRAIN + `
rounds = 3
print(train("banana bandana", rounds))` },
          { t: 'code', q: 'Write the body of `encode`, which applies each merge in turn to the letters of any text.',
            starter: AI3_SING + `
` + AI3_TOOLS + `
` + AI3_TRAIN + `
def encode(text, merges):
    tokens = list(text)

    return tokens

merges = train(text, 3)
words = ["singing", "ringer"]
for word in words:
    print(encode(word, merges))`,
            expect: "['sing', 'ing']\n['r', 'ing', 'e', 'r']",
            vary: { name: 'words', cases: [['["sings", "wing"]', "['sing', 's']\n['w', 'ing']"], ['["rings"]', "['r', 'ing', 's']"]] },
            nudge: 'One loop over the merges. Each one gives you a new list of tokens.',
            hint: '`for pair in merges:` with `tokens = merge(tokens, pair)` inside.',
            sol: AI3_SING + `
` + AI3_TOOLS + `
` + AI3_TRAIN + `
` + AI3_ENCODE + `
merges = train(text, 3)
words = ["singing", "ringer"]
for word in words:
    print(encode(word, merges))`,
            why: 'Common words end up as one token, and rare ones are spelt out from a few. That’s why a model’s limits and prices are counted in tokens, not words.' }
        ]
      },
      {
        id: 'a9l3', title: 'Order, and the window', blurb: 'Telling a model where each token is, and how far back it can see',
        steps: [
          { t: 'learn', h: 'A mix forgets the order',
            md: '“dog bites man” and “man bites dog” are different stories. But attention mixes vectors by adding them up, and adding doesn’t care about order.\n\nHere is the plainest mix, an average. The two sentences come out exactly the same.',
            code: AI3_BITES + `
def average(vectors):
    out = [0.0, 0.0]
    for v in vectors:
        out[0] += v[0] / len(vectors)
        out[1] += v[1] / len(vectors)
    return out

` + AI3_SHOW + `
for s in ["dog bites man", "man bites dog"]:
    vectors = [vec[w] for w in s.split()]
    show(average(vectors))` },
          { t: 'learn', h: 'A vector for each position',
            md: 'The fix is to tell every token where it is. Each position gets a vector of its own, and it’s added to the vector of the token that sits there.\n\nNow “dog” at the front and “dog” at the end are different lists of numbers, and everything further on can tell them apart. In many models the position vectors are learned in training, like every other number.',
            code: AI3_BITES + AI3_POS + `
` + AI3_EMBED(AI3_EMBED_BODY) + `
` + AI3_SHOW + `
first = embed(["dog", "bites", "man"])
second = embed(["man", "bites", "dog"])
show(first[0])
show(second[2])` },
          { t: 'choice', q: 'Why does a model built on attention need position vectors?',
            opts: ['Attention adds vectors up, and a sum is the same in any order', 'Tokens can’t be turned into vectors without them', 'They make the vocabulary smaller', 'They stop the loss rising'], a: 0,
            why: 'Without them, a sentence is a bag of words. With them, each token carries its place, and queries and keys can use it.' },
          { t: 'learn', h: 'The context window',
            md: 'A model can only look back over a fixed number of tokens, which is its context window. Anything earlier simply isn’t there.\n\nThis chat is 25 tokens, and the window here is 12. By the time the last question is asked, the name has fallen out of it.\n\nApps work round the limit. Some send a summary of what fell out, and some keep the important facts and send them every time.',
            code: AI3_CHAT + `print(len(chat), "tokens")
visible = chat[-12:]
print(" ".join(visible))
print("sam" in visible)` },
          { t: 'choice', q: 'A model’s window is 1,000 tokens, and a conversation has reached 1,400. What can it see of the first 400?',
            opts: ['Nothing, unless the app sends them again in some shorter form', 'All of them, but more faintly than the rest', 'Every other token, to save room', 'Only the questions, not the answers to them'], a: 0,
            why: 'The window is a hard edge. A model doesn’t half-remember what fell outside it: it was never given it.' },
          { t: 'code', q: 'Write the body of `embed`. For each word, add its vector from `vec` to the vector for its position from `pos`, number by number, and collect the results.',
            starter: AI3_BITES + AI3_POS + `
` + AI3_EMBED(`
`) + `
` + AI3_SHOW + `
words = ["man", "bites", "dog"]
for v in embed(words):
    show(v)`,
            expect: '[0.2, 0.9]\n[0.6, 0.4]\n[1.0, 0.1]',
            vary: { name: 'words', cases: [['["dog", "bites", "man"]', '[0.8, 0.3]\n[0.6, 0.4]\n[0.4, 0.7]'], ['["dog", "dog"]', '[0.8, 0.3]\n[0.9, 0.2]']] },
            nudge: 'A loop over the positions, because you need the number `i` to look up both the word and its position vector.',
            hint: '`for i in range(len(words)):` with `v = vec[words[i]]`, `p = pos[i]` and `out.append([v[0] + p[0], v[1] + p[1]])`.',
            sol: AI3_BITES + AI3_POS + `
` + AI3_EMBED(AI3_EMBED_BODY) + `
` + AI3_SHOW + `
words = ["man", "bites", "dog"]
for v in embed(words):
    show(v)` },
          { t: 'code', q: 'Write `window(tokens, size)`, which returns only the last `size` tokens. Then the program prints what the model can see, and how many tokens were dropped.',
            starter: AI3_CHAT + `
def window(tokens, size):
    return tokens

size = 8
seen = window(chat, size)
print(" ".join(seen))
print(len(chat) - len(seen), "dropped")`,
            expect: '? six . what is my name ?\n17 dropped',
            vary: { name: 'size', cases: [['5', 'what is my name ?\n20 dropped'], ['30', 'my name is sam . what is two plus two ? four . and three plus three ? six . what is my name ?\n0 dropped']] },
            nudge: 'A slice with a negative start counts from the end of the list.',
            hint: '`return tokens[-size:]`',
            sol: AI3_CHAT + `
def window(tokens, size):
    return tokens[-size:]

size = 8
seen = window(chat, size)
print(" ".join(seen))
print(len(chat) - len(seen), "dropped")` }
        ]
      }
    ]
  },
  {
    id: 'a10', title: 'A transformer block',
    lessons: [
      {
        id: 'a10l1', title: 'Looking only backwards', blurb: 'Every token asks at once, and none may see ahead',
        steps: [
          { t: 'learn', h: 'Every word asks',
            md: 'In Level 2 one word asked a question, and the rest answered. In a real model every token asks at once, each with a query of its own. That’s called self-attention.\n\nEach row here is one word’s attention over the whole sentence. The last row is “bank”, with most of its weight on “river”, as before.',
            code: AI3_ATT_HEAD + `
words = ["the", "muddy", "river", "bank"]
keys = [key[w] for w in words]
for w in words:
    scores = [dot(query[w], k) for k in keys]
    show(softmax(scores))` },
          { t: 'learn', h: 'No looking ahead',
            md: 'A model is trained to guess the next token. If “the” could attend to “muddy”, the answer would be sitting in its own input, and it would learn nothing.\n\nSo each position may look only at itself and at what came before. The first row has one weight, the second two, and so on. This is causal attention, and it’s the kind that models which write text use.',
            code: AI3_ATT_HEAD + `
words = ["the", "muddy", "river", "bank"]
for i in range(len(words)):
    seen = words[:i + 1]
    q = query[words[i]]
    scores = [dot(q, key[w]) for w in seen]
    show(softmax(scores))` },
          { t: 'choice', q: 'Why may a token not attend to the tokens after it?',
            opts: ['It’s learning to guess what comes next, and seeing it gives that away', 'The later tokens have no keys made for them yet', 'Attention only works on short lists of tokens', 'To make each token’s weights add up to exactly 1'], a: 0,
            why: 'When the model writes, the later tokens don’t exist yet. Training has to match that, or the model would lean on something it won’t have.' },
          { t: 'learn', h: 'One sentence, many lessons',
            md: 'Because no position sees ahead, a single pass over a sentence trains every position at once. Each one has to guess its own next token from what it can see.\n\nA four-token sentence is three examples. A text of a million tokens is nearly a million.',
            code: AI3_EXAMPLES(AI3_EXAMPLES_BODY) + `
sentence = ["the", "river", "bank", "flooded"]
for context, nxt in examples(sentence):
    print(context, "->", nxt)` },
          { t: 'choice', q: 'How many next-token examples does a sentence of 6 tokens give?',
            opts: ['5', '6', '1', '36'], a: 0,
            why: 'Every token but the first is the answer to an example: guess it from the tokens before it.' },
          { t: 'code', q: 'Write the body of `causal`. For each position, score that word’s query against the keys of the words up to and including it, and add the softmax of those scores to `rows`.',
            starter: AI3_ATT_HEAD + `
` + AI3_CAUSAL(`
`) + `
words = ["the", "river", "bank"]
for row in causal(words):
    show(row)`,
            expect: '[1.0]\n[0.26, 0.74]\n[0.1, 0.78, 0.12]',
            vary: { name: 'words', cases: [['["the", "money", "bank"]', '[1.0]\n[0.27, 0.73]\n[0.1, 0.78, 0.12]'], ['["river", "bank"]', '[1.0]\n[0.86, 0.14]']] },
            nudge: 'Position `i` sees `words[:i + 1]`, and asks with the query of `words[i]`.',
            hint: '`for i in range(len(words)):` with `seen = words[:i + 1]`, `q = query[words[i]]`, `keys = [key[w] for w in seen]`, `scores = [dot(q, k) for k in keys]` and `rows.append(softmax(scores))`.',
            sol: AI3_ATT_HEAD + `
` + AI3_CAUSAL(AI3_CAUSAL_BODY) + `
words = ["the", "river", "bank"]
for row in causal(words):
    show(row)` },
          { t: 'code', q: 'Write the body of `examples`, which turns a list of tokens into training examples: each is a tuple of the tokens so far, and the token that comes next.',
            starter: AI3_EXAMPLES(`
`) + `
tokens = ["the", "money", "bank", "closed"]
for context, nxt in examples(tokens):
    print(context, "->", nxt)`,
            expect: "['the'] -> money\n['the', 'money'] -> bank\n['the', 'money', 'bank'] -> closed",
            vary: { name: 'tokens', cases: [['["a", "b"]', "['a'] -> b"], ['["go", "on", "now"]', "['go'] -> on\n['go', 'on'] -> now"]] },
            nudge: 'Start at position 1, because the first token has nothing before it.',
            hint: '`for i in range(1, len(tokens)):` with `out.append((tokens[:i], tokens[i]))`.',
            sol: AI3_EXAMPLES(AI3_EXAMPLES_BODY) + `
tokens = ["the", "money", "bank", "closed"]
for context, nxt in examples(tokens):
    print(context, "->", nxt)` }
        ]
      },
      {
        id: 'a10l2', title: 'Add, don’t replace', blurb: 'Residual connections, the small network after attention, and counting parameters',
        steps: [
          { t: 'learn', h: 'Keep the original',
            md: 'Attention hands “bank” a mix of the words around it. If that mix replaced the word’s own vector, “bank” itself would nearly vanish: it only had 12 per cent of the weight.\n\nSo the mix is added to the vector that was already there. This is a residual connection. Each step of a model adds a correction to what’s flowing through, and never throws the original away.',
            code: AI3_RES_HEAD + `
` + AI3_ADD + `
words = ["the", "river", "bank"]
old = value["bank"]
mixed = attend(words)
show(old)
show(mixed)
show(add(old, mixed))` },
          { t: 'learn', h: 'Then think it over',
            md: 'Attention gathers information from other positions. After it, a small network like unit 5’s works on each position’s vector on its own, and its output is added back as well.\n\nThis one is wired by hand: two neurons with a `relu`, then one more sum. It pushes the vector further the way it already leans. In a real model its weights are trained, and it’s where a large share of the parameters sit.',
            code: AI3_RES_HEAD + `
` + AI3_ADD + `
def relu(x):
    return x if x > 0 else 0

def feed_forward(x):
    h = [relu(x[0] - x[1]), relu(x[1] - x[0])]
    d = 0.5 * (h[0] - h[1])
    return [d, -d]

words = ["the", "river", "bank"]
x = add(value["bank"], attend(words))
show(x)
show(add(x, feed_forward(x)))` },
          { t: 'choice', q: 'What does a residual connection do?',
            opts: ['Adds a step’s output to its input, so nothing already there is lost', 'Replaces a vector with the average of its neighbours', 'Removes the weights that training didn’t change', 'Stops a token attending to itself'], a: 0,
            why: 'It also helps training. The blame passes straight back through an addition, so even the first layers of a deep stack get a clear signal.' },
          { t: 'learn', h: 'A block, and a stack of them',
            md: 'Attention then add, a small network then add: that’s one transformer block. A model is a stack of them, each taking the vectors the last one produced.\n\nCounting the numbers shows where a model’s size comes from. With vectors of `d` numbers: a table of tokens and a table of positions, then in each block four grids of `d` by `d` for attention, and eight more for the network.\n\nThe smallest GPT-2, from 2019, has 50,257 tokens, vectors of 768 numbers, 12 blocks and a window of 1,024. This count leaves out a few small extras, and lands within a tenth of one per cent of the 124 million usually quoted.',
            code: AI3_COUNT + `
print(count(6, 2, 1, 3))
print(count(50257, 768, 12, 1024))` },
          { t: 'choice', q: 'In that count for GPT-2, where are most of the parameters?',
            opts: ['In the 12 blocks, whose grids grow with the square of the vector size', 'In the table of positions, one row for each place', 'In the softmax at the end, which covers every token', 'They’re shared out equally between all the parts'], a: 0,
            why: 'The blocks hold about 85 million of the 124 million, and the table of tokens most of the rest. Making the vectors twice as long makes every grid four times as big.' },
          { t: 'code', q: 'Write `add(a, b)`, which adds two vectors number by number. Then the program shows “bank” after attention, with its own vector kept.',
            starter: AI3_RES_HEAD + `
def add(a, b):
    return []

words = ["the", "river", "bank"]
old = value[words[-1]]
show(add(old, attend(words)))`,
            expect: '[0.71, 0.0]',
            vary: { name: 'words', cases: [['["the", "money", "bank"]', '[-0.61, 0.7]'], ['["the", "bank"]', '[0.04, 0.36]']] },
            nudge: '`zip(a, b)` hands over one number from each vector at a time.',
            hint: '`return [x + y for x, y in zip(a, b)]`',
            sol: AI3_RES_HEAD + `
` + AI3_ADD + `
words = ["the", "river", "bank"]
old = value[words[-1]]
show(add(old, attend(words)))` },
          { t: 'code', q: 'Write `count`. The tables hold `vocab * d` numbers for the tokens and `window * d` for the positions. Each block has `4 * d * d` for attention and `8 * d * d` for its network. Return the total.',
            starter: `def count(vocab, d, blocks, window):
    return 0

print(count(6, 2, 1, 3))
blocks = 12
print(count(50257, 768, blocks, 1024))`,
            expect: '66\n124318464',
            vary: { name: 'blocks', cases: [['0', '66\n39383808'], ['24', '66\n209253120']] },
            nudge: 'The two tables are counted once. What’s in a block is counted once for every block.',
            hint: '`return vocab * d + window * d + blocks * (4 * d * d + 8 * d * d)`',
            sol: AI3_COUNT + `
print(count(6, 2, 1, 3))
blocks = 12
print(count(50257, 768, blocks, 1024))`,
            why: 'Twelve blocks, 124 million numbers, and every one of them found by the training loop from unit 6. Today’s largest models are the same recipe with far more blocks and far longer vectors.' }
        ]
      },
      {
        id: 'a10l3', title: 'Build: a tiny transformer', blurb: 'Three stages: embed, one block, and the next token', build: true,
        steps: [
          { t: 'learn', h: 'The whole shape, in miniature',
            md: 'This build runs a sentence through every part of a transformer, with numbers small enough to follow: tokens to vectors with their positions, one block of attention with a residual connection, then a score for every token in the vocabulary.\n\nIt should guess that “the river bank” goes on to “flooded”, and that “the money bank” goes on to “closed”. The helpers are ones you’ve written. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `embed(words)`: for each position, add the word’s vector from `emb` to that position’s vector from `pos`, using `add`. Then `show` each vector for the sentence.',
            starter: AI3_T_HEAD + `
def embed(words):
    vectors = []

    return vectors

`,
            expect: '[0.1, 0.1]\n[0.9, -0.2]\n[0.1, 0.2]',
            must: [[/add\s*\(\s*emb\s*\[/, 'Each vector is `add(emb[words[i]], pos[i])`.']],
            nudge: 'A loop over the positions, then a loop that shows what `embed` returned.',
            hint: 'In `embed`: `for i in range(len(words)): vectors.append(add(emb[words[i]], pos[i]))`. Then `for v in embed(words): show(v)`.',
            sol: AI3_T1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `block(words, vectors)`. Score each word’s key against `query`, turn the scores into weights, and mix the vectors. Return the last vector with the mix added to it. Then `show` the block’s output for the sentence.',
            starter: AI3_T1 + `\n`,
            expect: '[0.1, 0.1]\n[0.9, -0.2]\n[0.1, 0.2]\n[0.82, 0.08]',
            must: [[/def\s+block\s*\(/, 'Define `block(words, vectors)`.'], [/vectors\s*\[\s*-1\s*\]/, 'The residual connection adds the mix to the last word’s own vector, `vectors[-1]`.']],
            nudge: 'It’s attention from Level 2, followed by one `add`.',
            hint: 'In `block`: `keys = [key[w] for w in words]`, `scores = [dot(query, k) for k in keys]`, `weights = softmax(scores)`, `mixed = mix(vectors, weights)`, `return add(vectors[-1], mixed)`. Then `show(block(words, embed(words)))`.',
            sol: AI3_T2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `predict(words)`. Run `embed` and `block`, then score every token: the dot product of the block’s output with that token’s row of `out`. Take the softmax, and return the token from `vocab` with the highest chance. Print the prediction for the sentence, then for `["the", "money", "bank"]`.',
            starter: AI3_T2 + `\n`,
            expect: '[0.1, 0.1]\n[0.9, -0.2]\n[0.1, 0.2]\n[0.82, 0.08]\nflooded\nclosed',
            must: [[/def\s+predict\s*\(/, 'Define `predict(words)`.'], [/block\s*\(\s*words\s*,\s*embed\s*\(\s*words\s*\)\s*\)/, 'Inside `predict`, the vector to score is `block(words, embed(words))`.']],
            nudge: 'Scores for six tokens, softmax, then find the place of the biggest chance.',
            hint: 'In `predict`: `x = block(words, embed(words))`, `scores = [dot(x, row) for row in out]`, `chances = softmax(scores)`. Keep the best place: `best = 0`, and for each `i`, `if chances[i] > chances[best]: best = i`. Return `vocab[best]`.',
            sol: AI3_T3,
            why: 'Tokens, positions, attention that only looks back, a residual connection, and a chance for every possible next token. A real model has trained numbers, a small network in every block, and many blocks, and it does nothing else.' }
        ]
      }
    ]
  }
);
