/* TypeScript, Level 2 (units ts5 to ts8): missing values, lists and lookups, shapes that say what they are, and generics.
   The same rules as Level 1 (course-ts.js): exact outputs, oops: true on an example meant to stop with an error, \` and \${ for
   a TypeScript template literal inside these JavaScript template strings. */
var TS_SCORES1 = `type Scores = Record<string, number[]>;

function add(scores: Scores, name: string,
             points: number): void {
  if (!(name in scores)) scores[name] = [];
  scores[name].push(points);
}

const board: Scores = {};
add(board, "Ann", 7);
add(board, "Bo", 5);
add(board, "Ann", 4);
console.log(board["Ann"].length, board["Bo"][0]);
`;
var TS_SCORES2 = TS_SCORES1 + `
function total(scores: Scores, name: string): number {
  let sum = 0;
  for (const p of scores[name] ?? []) sum += p;
  return sum;
}

function leader(scores: Scores): string | undefined {
  let best: string | undefined;
  for (const name in scores) {
    if (best === undefined ||
        total(scores, name) > total(scores, best)) {
      best = name;
    }
  }
  return best;
}

console.log(total(board, "Ann"), leader(board));
`;
var TS_SCORES3 = TS_SCORES2 + `
function table(scores: Scores): string[] {
  const rows: [string, number][] = [];
  for (const name in scores) {
    rows.push([name, total(scores, name)]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  return rows.map(([name, t]) => \`\${name}: \${t}\`);
}

add(board, "Cy", 12);
for (const line of table(board)) console.log(line);
`;
var TS_ORDER0 = `type Status =
  | { state: "placed" }
  | { state: "shipped"; tracking: string }
  | { state: "delivered"; day: string };
`;
var TS_ORDER1 = TS_ORDER0 + `
function describe(s: Status): string {
  switch (s.state) {
    case "placed": return "Placed, waiting to go";
    case "shipped": return "On its way: " + s.tracking;
    case "delivered": return "Delivered on " + s.day;
  }
}

console.log(describe({ state: "shipped",
  tracking: "RX42" }));
`;
var TS_ORDER2 = TS_ORDER1 + `
function next(s: Status, info: string): Status {
  switch (s.state) {
    case "placed":
      return { state: "shipped", tracking: info };
    case "shipped":
      return { state: "delivered", day: info };
    case "delivered":
      return s;
  }
}

const sent = next({ state: "placed" }, "RX42");
console.log(describe(next(sent, "Friday")));
`;
var TS_ORDER3 = TS_ORDER2 + `
const steps = ["RX42", "Friday", "Saturday"];
let s: Status = { state: "placed" };
console.log(describe(s));
for (const info of steps) {
  s = next(s, info);
  console.log(describe(s));
}
`;
var TS_STACK1 = `type Stack<T> = { items: T[] };

function push<T>(s: Stack<T>, item: T): void {
  s.items.push(item);
}

function pop<T>(s: Stack<T>): T | undefined {
  return s.items.pop();
}

const plates: Stack<string> = { items: [] };
push(plates, "blue");
push(plates, "red");
console.log(pop(plates), plates.items.length);
`;
var TS_STACK2 = TS_STACK1 + `
function peek<T>(s: Stack<T>): T | undefined {
  return s.items[s.items.length - 1];
}

function size<T>(s: Stack<T>): number {
  return s.items.length;
}

const nums: Stack<number> = { items: [3, 9] };
console.log(peek(nums), size(nums));
`;
var TS_STACK3 = TS_STACK2 + `
const undo: Stack<string> = { items: [] };
for (const word of ["Hello", "there", "world"]) {
  push(undo, word);
}
const gone = pop(undo);
console.log("Undid:", gone ?? "nothing");
console.log(undo.items.join(" "));
`;

COURSE_TS.units.push(
  {
    id: 'ts5', title: 'Missing values',
    lessons: [
      {
        id: 'ts5l1', title: 'null and undefined', blurb: 'Values that might not be there, and making sure before you use them',
        steps: [
          { t: 'learn', h: 'Nothing, as a type', oops: true,
            md: 'Some values might not exist. `find` gives back `undefined` when nothing matches, so TypeScript says its result is the item’s type, or `undefined`.\n\nUsing it as if it were definitely there is refused. In plain JavaScript this is one of the commonest crashes of all.',
            code: `const names = ["Ann", "Bo", "Cy"];
const found = names.find(n => n.startsWith("D"));
console.log(found.length);` },
          { t: 'learn', h: 'Check, and it’s safe',
            md: 'An `if` that rules out `undefined` narrows the type, as `typeof` did in Level 1. Inside it, TypeScript knows the value is there.',
            code: `const names = ["Ann", "Bo", "Cy"];
const found = names.find(n => n.startsWith("B"));
if (found !== undefined) {
  console.log(found, found.length);
} else {
  console.log("nobody");
}` },
          { t: 'choice', q: 'What type does `names.find(…)` give, when `names` is a `string[]`?',
            opts: ['`string | undefined`', '`string`', '`string[]`', '`undefined`'], a: 0,
            why: 'It might find something, and it might not. The type says both, so you can’t forget the second.' },
          { t: 'learn', h: 'null, on purpose',
            md: '`undefined` usually means nobody set a value. `null` is the one people choose, to say “deliberately empty”. A type has to allow it: `string | null`.\n\n`prompt` is typed that way, because the person might cancel instead of answering.',
            code: `let winner: string | null = null;
console.log(winner === null ? "no winner yet" : winner);
winner = "Bo";
console.log(winner === null ? "no winner yet" : winner);` },
          { t: 'blank', q: 'Allow the nickname to be deliberately empty', code: `let nickname: string | ___ = null;`, gaps: ['null'],
            opts: ['null', 'empty', 'none', 'void'],
            why: '`null` is a type with one value, `null`. Joined to `string` with a bar, it allows either.' },
          { t: 'code', q: 'Write `initial`, which takes a `string | null` and returns its first letter, or `?` when it’s null.',
            starter: `function initial() {
}

console.log(initial("Zoe"));
console.log(initial(null));`,
            expect: 'Z\n?',
            must: [[/initial\s*\(\s*\w+\s*:\s*(string\s*\|\s*null|null\s*\|\s*string)\s*\)\s*:\s*string/, 'Type it: `function initial(name: string | null): string`.']],
            nudge: 'Check for `null` first. After that, TypeScript knows it’s a string.',
            hint: '`if (name === null) return "?"; return name[0];`',
            sol: `function initial(name: string | null): string {
  if (name === null) return "?";
  return name[0];
}

console.log(initial("Zoe"));
console.log(initial(null));` },
          { t: 'fix', q: 'TypeScript refuses this, because the city might not be found. Check for that, and print `not found` when it isn’t there.',
            starter: `const cities = ["Leeds", "York", "Hull"];
const pick = cities.find(c => c.length === 4);
console.log(pick.toUpperCase());`,
            expect: 'YORK',
            vary: { name: 'cities', cases: [['["Bath", "Ely"]', 'BATH'], ['["Leeds"]', 'not found']] },
            must: [[/undefined|if\s*\(\s*!?\s*pick|pick\s*\?\s*|\?\?|\?\./, 'Deal with the case where nothing is found.']],
            mustNot: [[/pick!/, 'A `!` tells TypeScript to stop worrying, without making the code any safer. Check instead.']],
            nudge: 'One `if`, with two different things to print.',
            hint: '`if (pick !== undefined) { console.log(pick.toUpperCase()); } else { console.log("not found"); }`',
            sol: `const cities = ["Leeds", "York", "Hull"];
const pick = cities.find(c => c.length === 4);
if (pick !== undefined) {
  console.log(pick.toUpperCase());
} else {
  console.log("not found");
}` }
        ]
      },
      {
        id: 'ts5l2', title: 'Two shortcuts', blurb: '?. to reach into something that might be missing, and ?? for a fallback',
        steps: [
          { t: 'learn', h: 'Reaching in carefully',
            md: '`?.` reads a property only if the thing before it exists. If it doesn’t, the whole expression is `undefined`, instead of a crash. TypeScript knows that, and adds `undefined` to the type.',
            code: `type User = { name: string; address?: { town: string } };

const a: User = {
  name: "Ann",
  address: { town: "Ripon" },
};
const b: User = { name: "Bo" };
console.log(a.address?.town);
console.log(b.address?.town);` },
          { t: 'learn', h: 'A fallback with ??',
            md: '`??` uses the right-hand side only when the left is `null` or `undefined`. Together with `?.`, it reads a value that might be missing, and says what to use instead, in one line.',
            code: `type User = { name: string; address?: { town: string } };

const b: User = { name: "Bo" };
console.log(b.address?.town ?? "no town");` },
          { t: 'learn', h: 'Why not ||?',
            md: '`||` also gives a fallback, but it treats `0`, `""` and `false` as missing too. A score of nought isn’t missing. `??` only steps in for `null` and `undefined`.',
            code: `const score: number | undefined = 0;
console.log(score || 10);
console.log(score ?? 10);` },
          { t: 'choice', q: '`volume` is `0`. What does `volume ?? 5` give?',
            opts: ['`0`', '`5`', '`undefined`', '`null`'], a: 0,
            why: '0 is a real value, not a missing one, so `??` keeps it. `volume || 5` would have given 5.' },
          { t: 'code', q: 'Print each pet’s vet’s phone number, or `no vet` when there isn’t one. Use `?.` and `??`.',
            starter: `type Pet = { name: string; vet?: { phone: string } };

const pets: Pet[] = [
  { name: "Rex", vet: { phone: "0161 496 0001" } },
  { name: "Tib" },
];
`,
            expect: '0161 496 0001\nno vet',
            must: [[/\?\./, 'Use `?.` to reach into `vet`.'], [/\?\?/, 'Use `??` for the fallback.']],
            nudge: 'A loop over the pets, with one line inside.',
            hint: '`for (const p of pets) { console.log(p.vet?.phone ?? "no vet"); }`',
            sol: `type Pet = { name: string; vet?: { phone: string } };

const pets: Pet[] = [
  { name: "Rex", vet: { phone: "0161 496 0001" } },
  { name: "Tib" },
];
for (const p of pets) {
  console.log(p.vet?.phone ?? "no vet");
}` },
          { t: 'fix', q: 'A volume of 0 should stay 0, and a missing volume should be 5. This prints 5 both times. Fix it.',
            starter: `function volume(v?: number): number {
  return v || 5;
}

console.log(volume(0));
console.log(volume());`,
            expect: '0\n5',
            mustNot: [[/\|\|/, '`||` treats 0 as missing. Use `??`.']],
            must: [[/\?\?|[!=]==?\s*undefined|undefined\s*[!=]==?/, 'Give the fallback only when `v` is missing: `return v ?? 5;`.']],
            nudge: 'Only one operator needs to change.',
            hint: '`return v ?? 5;`',
            sol: `function volume(v?: number): number {
  return v ?? 5;
}

console.log(volume(0));
console.log(volume());` }
        ]
      },
      {
        id: 'ts5l3', title: 'When you know better', blurb: '! and as: telling TypeScript to trust you, and why to do it rarely',
        steps: [
          { t: 'learn', h: 'The exclamation mark',
            md: 'A `!` after a value tells TypeScript “this isn’t null or undefined, trust me”. The type check passes. But nothing is checked when the code runs, so if you were wrong, it crashes anyway.',
            code: `const names = ["Ann", "Bo"];
const pick = names.find(n => n.length === 3)!;
console.log(pick.toUpperCase());` },
          { t: 'learn', h: 'Wrong, and nobody warned you',
            md: 'Here the `!` is wrong: nothing matches. TypeScript believed it and said nothing, and the program fell over with a TypeError when it ran. That’s why a check is better: it handles the case the `!` only hoped away.',
            oops: true,
            code: `const names = ["Ann", "Bo"];
const pick = names.find(n => n.length === 9)!;
console.log(pick.toUpperCase());` },
          { t: 'learn', h: 'as',
            md: '`as` says “treat this value as this type”. TypeScript allows it when the two types could plausibly match, and it checks nothing at run time either.\n\nYou’ll need `as` now and then, for data from outside your program. Level 3 shows a safer way to deal with that. Until then, prefer a check you can see.',
            code: `const raw: unknown = JSON.parse('{"title": "Emma"}');
const book = raw as { title: string };
console.log(book.title);` },
          { t: 'choice', q: 'What does a `!` after a value do when the program runs?',
            opts: ['Nothing: it only changes what TypeScript believes', 'It stops the program if the value is missing', 'It replaces a missing value with an empty one', 'It checks the type, and prints a warning'], a: 0,
            why: 'Like every type in Loop, the `!` is removed before the code runs. It only silences the check.' },
          { t: 'spot', q: 'Which line could crash when the program runs, though TypeScript accepts it?',
            code: `function first(xs: string[]): string {\n  const x = xs[0] ?? "";\n  const y = xs.find(s => s !== "")!;\n  return x + y;\n}`, a: 3,
            why: 'The `!` claims something was found. If every string is empty, `find` gives `undefined`, and the `!` hid that from TypeScript.' },
          { t: 'fix', q: 'This uses `!` to silence TypeScript, and crashes when nothing is found. Take the `!` away and handle that case: print `nothing over 10` instead.',
            starter: `const prices = [4, 7, 9];
const big = prices.find(p => p > 10)!;
console.log("First over 10: " + big);`,
            expect: 'nothing over 10',
            vary: { name: 'prices', cases: [['[4, 12, 15]', 'First over 10: 12']] },
            mustNot: [[/\)\s*!/, 'Take away the `!` after the `find`.']],
            nudge: 'Without the `!`, the type is `number | undefined`. Check it before you use it.',
            hint: '`if (big === undefined) { console.log("nothing over 10"); } else { console.log("First over 10: " + big); }`',
            sol: `const prices = [4, 7, 9];
const big = prices.find(p => p > 10);
if (big === undefined) {
  console.log("nothing over 10");
} else {
  console.log("First over 10: " + big);
}`,
            why: 'Interesting that `"First over 10: " + undefined` wouldn’t have crashed at all: it would have printed a sentence ending in undefined. A check catches the quiet mistakes as well as the loud ones.' }
        ]
      }
    ]
  },
  {
    id: 'ts6', title: 'Lists and lookups',
    lessons: [
      {
        id: 'ts6l1', title: 'Tuples', blurb: 'A short list where each place has its own type',
        steps: [
          { t: 'learn', h: 'A pair, with a type for each place',
            md: 'An ordinary list holds any number of one type. A tuple has a fixed length, and each place has its own type: `[string, number]` is a string, then a number.\n\nTake one apart with square brackets on the left of the `=`.',
            code: `const best: [string, number] = ["Ann", 31];
const [who, score] = best;
console.log(who, score + 1);` },
          { t: 'learn', h: 'Returning two things',
            md: 'A function can return a tuple when two values belong together. Whoever calls it gets both, with the right type on each.',
            code: `function minMax(xs: number[]): [number, number] {
  return [Math.min(...xs), Math.max(...xs)];
}

const [lo, hi] = minMax([4, 9, 2, 7]);
console.log(lo, hi, hi - lo);` },
          { t: 'choice', q: 'With `const p: [string, number] = ["Bo", 7]`, what type is `p[1]`?',
            opts: ['`number`', '`string`', '`string | number`', '`[string, number]`'], a: 0,
            why: 'Each place in a tuple has its own type. The second is a `number`.' },
          { t: 'blank', q: 'A list of name and age pairs', code: `const people: [___, ___][] = [["Ann", 31]];`, gaps: ['string', 'number'],
            opts: ['string', 'number', 'boolean', 'any'],
            why: 'Each pair is `[string, number]`, and `[]` after it makes a list of them.' },
          { t: 'code', q: 'Write `split`, which takes a full name and returns a tuple of the first name and the rest. Split at the first space, with `indexOf(" ")`.',
            starter: `function split() {
}

const [first, rest] = split("Mary Ann Evans");
console.log(first);
console.log(rest);`,
            expect: 'Mary\nAnn Evans',
            must: [[/split\s*\(\s*\w+\s*:\s*string\s*\)\s*:\s*\[\s*string\s*,\s*string\s*\]/, 'Type it: `function split(full: string): [string, string]`.']],
            nudge: 'Find the space, then take the part before it and the part after it.',
            hint: '`const i = full.indexOf(" "); return [full.slice(0, i), full.slice(i + 1)];`',
            sol: `function split(full: string): [string, string] {
  const i = full.indexOf(" ");
  return [full.slice(0, i), full.slice(i + 1)];
}

const [first, rest] = split("Mary Ann Evans");
console.log(first);
console.log(rest);` },
          { t: 'code', q: 'Each pair is a name and a number of laps. Print each one as `Ann: 12 laps`, taking the pair apart in the loop.',
            starter: `const laps: [string, number][] = [
  ["Ann", 12],
  ["Bo", 9],
];
`,
            expect: 'Ann: 12 laps\nBo: 9 laps',
            must: [[/for\s*\(\s*const\s*\[/, 'Take each pair apart in the loop: `for (const [name, n] of laps)`.']],
            nudge: 'Square brackets can take a pair apart in the loop itself.',
            hint: '`for (const [name, n] of laps) { console.log(name + ": " + n + " laps"); }`',
            sol: `const laps: [string, number][] = [
  ["Ann", 12],
  ["Bo", 9],
];
for (const [name, n] of laps) {
  console.log(name + ": " + n + " laps");
}` }
        ]
      },
      {
        id: 'ts6l2', title: 'Records', blurb: 'Lookups from a key to a value, with a type on both',
        steps: [
          { t: 'learn', h: 'Keys and values',
            md: 'An object used as a lookup has a type of its own: `Record<string, number>` means any string key, each with a number value.',
            code: `const stock: Record<string, number> = {
  apples: 12,
  pears: 0,
};
stock.plums = 7;
console.log(stock.apples + stock.plums);` },
          { t: 'learn', h: 'Only these keys',
            md: 'The key type can be a union of exact words. Then every key must be there, and no other is allowed. It’s a tidy way to keep one value for each choice.',
            code: `type Size = "S" | "M" | "L";

const price: Record<Size, number> = {
  S: 8, M: 10, L: 12,
};
const order: Size[] = ["M", "L", "M"];
let total = 0;
for (const s of order) total += price[s];
console.log(total);` },
          { t: 'learn', h: 'A key that isn’t there',
            md: 'With `Record<string, number>`, TypeScript normally assumes every key you ask for has a number. (The setting `noUncheckedIndexedAccess`, which `tsc --init` turns on, makes it add `undefined` instead.) Ask for one that isn’t there, and you get `undefined` when it runs. Check with `in`, or use `??`, whenever a key might be missing.',
            code: `const stock: Record<string, number> = { apples: 12 };
console.log("kiwis" in stock);
console.log(stock["kiwis"] ?? 0);` },
          { t: 'choice', q: '`price` is a `Record<"S" | "M" | "L", number>`. Which is refused?',
            opts: ['`{ S: 8, M: 10 }`', '`{ S: 8, M: 10, L: 12 }`', '`{ L: 12, M: 10, S: 8 }`', '`{ S: 0, M: 0, L: 0 }`'], a: 0,
            why: 'With a union of exact keys, every key must be there. The first is missing `L`. Order doesn’t matter.' },
          { t: 'code', q: 'Count how often each word appears, in a `Record<string, number>`. Then print the count for `the`, and for `cat`.',
            starter: `const text = "the cat sat on the mat the end";
const words = text.split(" ");
const counts: Record<string, number> = {};
`,
            expect: '3\n1',
            must: [[/counts\s*\[\s*\w+\s*\]\s*=|counts\s*\[\s*\w+\s*\]\s*\+\+|counts\s*\[\s*\w+\s*\]\s*\+=/, 'Add to `counts[word]` inside a loop.']],
            nudge: 'A word not seen yet has no count, so start it from `?? 0`.',
            hint: '`for (const w of words) { counts[w] = (counts[w] ?? 0) + 1; }` then print `counts["the"]` and `counts["cat"]`.',
            sol: `const text = "the cat sat on the mat the end";
const words = text.split(" ");
const counts: Record<string, number> = {};
for (const w of words) {
  counts[w] = (counts[w] ?? 0) + 1;
}
console.log(counts["the"]);
console.log(counts["cat"]);` },
          { t: 'code', q: 'Give `fares` a type that allows only the three kinds of ticket, each with a price. Then print the cost of the trip: the fares for every ticket in `trip`, added up.',
            starter: `type Ticket = "adult" | "child" | "senior";

const fares = {
  adult: 4.5, child: 2, senior: 3,
};
const trip: Ticket[] = ["adult", "child", "child"];
`,
            expect: '8.5',
            must: [[/fares\s*:\s*Record\s*<\s*Ticket\s*,\s*number\s*>/, 'Type it: `const fares: Record<Ticket, number> = …`.']],
            nudge: 'Then a loop adds up `fares[t]` for every ticket.',
            hint: '`const fares: Record<Ticket, number> = { … };`, then `let total = 0; for (const t of trip) total += fares[t]; console.log(total);`.',
            sol: `type Ticket = "adult" | "child" | "senior";

const fares: Record<Ticket, number> = {
  adult: 4.5, child: 2, senior: 3,
};
const trip: Ticket[] = ["adult", "child", "child"];
let total = 0;
for (const t of trip) total += fares[t];
console.log(total);` }
        ]
      },
      {
        id: 'ts6l3', title: 'Build: a scoreboard', blurb: 'Three stages: add scores, find the leader, and print a table', build: true,
        steps: [
          { t: 'learn', h: 'A board for any game',
            md: 'This build keeps the scores for a game: a `Record` from each player’s name to a list of their points. Tuples come in at the end, to sort the table.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a type `Scores`: a `Record` from names to lists of numbers. Write `add`, which puts some points on a player’s list, making the list first if they’re new. Then run the four lines at the bottom of the hint.',
            starter: '',
            expect: '2 5',
            must: [[/type\s+Scores\s*=\s*Record\s*<\s*string\s*,\s*(number\[\]|Array<number>)\s*>/, 'Start with `type Scores = Record<string, number[]>;`.'], [/add\s*\(\s*\w+\s*:\s*Scores\s*,\s*\w+\s*:\s*string\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*void/, 'Type it: `function add(scores: Scores, name: string, points: number): void`.']],
            nudge: '`in` tells you whether the player already has a list.',
            hint: '`if (!(name in scores)) scores[name] = []; scores[name].push(points);`. At the bottom: `const board: Scores = {};`, `add(board, "Ann", 7);`, `add(board, "Bo", 5);`, `add(board, "Ann", 4);` and `console.log(board["Ann"].length, board["Bo"][0]);`.',
            sol: TS_SCORES1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `total`, which adds up a player’s points, and `leader`, which returns the name with the highest total, or `undefined` for an empty board. Print Ann’s total and the leader.',
            starter: TS_SCORES1 + `\n`,
            expect: '2 5\n11 Ann',
            must: [[/total\s*\(\s*\w+\s*:\s*Scores\s*,\s*\w+\s*:\s*string\s*\)\s*:\s*number/, 'Type `total`: `(scores: Scores, name: string): number`.'], [/leader\s*\(\s*\w+\s*:\s*Scores\s*\)\s*:\s*(string\s*\|\s*undefined|undefined\s*\|\s*string)/, 'Type `leader`: `(scores: Scores): string | undefined`.']],
            nudge: '`for (const name in scores)` goes through the players. Keep the best so far.',
            hint: 'In `leader`: `let best: string | undefined;`, then for each name, `if (best === undefined || total(scores, name) > total(scores, best)) best = name;`. Print `total(board, "Ann")` and `leader(board)`.',
            sol: TS_SCORES2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `table`, which returns a line for each player, like `Ann: 11`, highest first. Build a list of `[name, total]` tuples, sort it, then turn each into text. Add 12 points for Cy, and print the table.',
            starter: TS_SCORES2 + `\n`,
            expect: '2 5\n11 Ann\nCy: 12\nAnn: 11\nBo: 5',
            must: [[/\[\s*string\s*,\s*number\s*\]\s*\[\]/, 'Keep the rows as tuples: `const rows: [string, number][] = [];`.'], [/table\s*\(\s*\w+\s*:\s*Scores\s*\)\s*:\s*(string\[\]|Array<string>)/, 'Type it: `function table(scores: Scores): string[]`.']],
            nudge: '`sort((a, b) => b[1] - a[1])` puts the biggest total first.',
            hint: 'Push `[name, total(scores, name)]` for each player, sort, then `return rows.map(([name, t]) => name + ": " + t);`. Then `add(board, "Cy", 12);` and print each line of `table(board)`.',
            sol: TS_SCORES3,
            why: 'The `Record` keeps the data, functions with types work on it, and tuples carry two values that belong together. Nothing in it can mix up a name with a score.' }
        ]
      }
    ]
  },
  {
    id: 'ts7', title: 'Shapes that say what they are',
    lessons: [
      {
        id: 'ts7l1', title: 'A tag on every shape', blurb: 'A union of objects, each marked with what kind it is',
        steps: [
          { t: 'learn', h: 'Different shapes, one type',
            md: 'Sometimes a value can take several shapes, each with properties of its own. Give every shape the same property, here called `kind`, holding a different exact word. That’s a discriminated union.\n\nCheck the tag, and TypeScript narrows to the right shape, with the right properties.',
            code: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "rect"; w: number; h: number };

function area(s: Shape): number {
  if (s.kind === "circle") {
    return Math.round(3.14 * s.r * s.r);
  }
  return s.w * s.h;
}

console.log(area({ kind: "circle", r: 2 }));
console.log(area({ kind: "rect", w: 3, h: 4 }));` },
          { t: 'learn', h: 'The wrong property for the shape', oops: true,
            md: 'Until the tag is checked, only what every shape has can be used. A circle has no `w`, so reading it is refused.',
            code: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "rect"; w: number; h: number };

function width(s: Shape): number {
  return s.w;
}

console.log(width({ kind: "rect", w: 3, h: 4 }));` },
          { t: 'choice', q: 'Inside `if (s.kind === "rect") { … }`, which properties can be used?',
            opts: ['`kind`, `w` and `h`', 'Only `kind`', '`kind` and `r`', 'All of `kind`, `r`, `w` and `h`'], a: 0,
            why: 'Checking the tag narrows `s` to the rectangle shape, so its own properties are allowed.' },
          { t: 'learn', h: 'Results that can fail',
            md: 'The same trick describes a result that worked or didn’t, with different things in each case. The value is only there when it worked, and the reason only when it didn’t.',
            code: `type Result =
  | { ok: true; value: number }
  | { ok: false; reason: string };

function parseAge(text: string): Result {
  const n = Number(text);
  if (Number.isNaN(n)) {
    return { ok: false, reason: "not a number" };
  }
  return { ok: true, value: n };
}

const r = parseAge("forty");
console.log(r.ok ? r.value : r.reason);` },
          { t: 'code', q: 'Finish `describe`, which takes a `Pet` and returns `Rex barks` for a dog, or `Tib purrs 3 times` for a cat, using the cat’s `purrs`.',
            starter: `type Pet =
  | { kind: "dog"; name: string }
  | { kind: "cat"; name: string; purrs: number };

function describe() {
}

const pets: Pet[] = [
  { kind: "dog", name: "Rex" },
  { kind: "cat", name: "Tib", purrs: 3 },
];
for (const p of pets) console.log(describe(p));`,
            expect: 'Rex barks\nTib purrs 3 times',
            must: [[/describe\s*\(\s*\w+\s*:\s*Pet\s*\)\s*:\s*string/, 'Type it: `function describe(p: Pet): string`.'], [/\.kind\s*===?\s*"(dog|cat)"|switch\s*\(\s*\w+\.kind\s*\)/, 'Check the tag: `p.kind === "dog"`.']],
            nudge: 'Check the tag first. After that, the cat’s `purrs` can be used.',
            hint: '`function describe(p: Pet): string`, with `if (p.kind === "dog") return p.name + " barks";` and then the cat’s line.',
            sol: `type Pet =
  | { kind: "dog"; name: string }
  | { kind: "cat"; name: string; purrs: number };

function describe(p: Pet): string {
  if (p.kind === "dog") return p.name + " barks";
  return p.name + " purrs " + p.purrs + " times";
}

const pets: Pet[] = [
  { kind: "dog", name: "Rex" },
  { kind: "cat", name: "Tib", purrs: 3 },
];
for (const p of pets) console.log(describe(p));` },
          { t: 'code', q: 'Each result either worked, with a `value`, or didn’t, with a `reason`. Print the value of each that worked, and `failed: ` with the reason for each that didn’t.',
            starter: `type Result =
  | { ok: true; value: number }
  | { ok: false; reason: string };

const results: Result[] = [
  { ok: true, value: 42 },
  { ok: false, reason: "timed out" },
];
`,
            expect: '42\nfailed: timed out',
            must: [[/\.ok/, 'Check `ok` to tell the two apart.']],
            nudge: 'A loop, and an `if` on `r.ok` inside it.',
            hint: '`for (const r of results) { if (r.ok) console.log(r.value); else console.log("failed: " + r.reason); }`',
            sol: `type Result =
  | { ok: true; value: number }
  | { ok: false; reason: string };

const results: Result[] = [
  { ok: true, value: 42 },
  { ok: false, reason: "timed out" },
];
for (const r of results) {
  if (r.ok) console.log(r.value);
  else console.log("failed: " + r.reason);
}` }
        ]
      },
      {
        id: 'ts7l2', title: 'Every case handled', blurb: 'switch on the tag, and a check that nothing was forgotten',
        steps: [
          { t: 'learn', h: 'A switch on the tag',
            md: '`switch` on the tag reads well when there are several shapes. In each `case`, TypeScript knows exactly which shape it has.',
            code: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "square"; side: number }
  | { kind: "rect"; w: number; h: number };

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.round(3.14 * s.r ** 2);
    case "square": return s.side ** 2;
    case "rect": return s.w * s.h;
  }
}

console.log(area({ kind: "square", side: 5 }));` },
          { t: 'learn', h: 'Forgetting one', oops: true,
            md: 'Add a new shape, and forget it in the `switch`. Because the function promises a number, TypeScript sees that one shape would fall through and return nothing, and says so.',
            code: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "square"; side: number }
  | { kind: "tri"; base: number; h: number };

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.round(3.14 * s.r ** 2);
    case "square": return s.side ** 2;
  }
}

console.log(area({ kind: "tri", base: 4, h: 3 }));` },
          { t: 'learn', h: 'never: nothing left',
            md: 'After every case is handled, nothing can be left, and TypeScript gives what’s left the type `never`. Assigning it to a `never` variable in a `default` is a check that every case is covered. When someone adds a shape and forgets it, that line turns red.',
            code: `type Light = "red" | "amber" | "green";

function action(l: Light): string {
  switch (l) {
    case "red": return "stop";
    case "amber": return "get ready";
    case "green": return "go";
    default: {
      const missed: never = l;
      return missed;
    }
  }
}

console.log(action("amber"));` },
          { t: 'choice', q: 'Why write `const missed: never = l;` in the `default`?',
            opts: ['So TypeScript complains if a new case is ever left out', 'To make the switch run faster', 'To stop the program when an unknown light appears', 'Because every switch needs a default'], a: 0,
            why: 'While every case is handled, nothing reaches `default`, and `never` fits. Add a case and forget it, and something does reach it, which `never` refuses.' },
          { t: 'fix', q: 'A blue light was added to the type, and the switch wasn’t updated. TypeScript has caught it. Add a case that returns `ambulance`.',
            starter: `type Light = "red" | "amber" | "green" | "blue";

function action(l: Light): string {
  switch (l) {
    case "red": return "stop";
    case "amber": return "get ready";
    case "green": return "go";
    default: {
      const missed: never = l;
      return missed;
    }
  }
}

console.log(action("blue"));`,
            expect: 'ambulance',
            must: [[/case\s+"blue"/, 'Add `case "blue":` to the switch.'], [/const\s+missed\s*:\s*never/, 'Keep the `never` check. It caught this, and it will catch the next one.'], [/\|\s*"blue"\s*;/, 'Keep blue in the type. The switch is what needs to change.']],

            nudge: 'One more `case`, before the `default`.',
            hint: '`case "blue": return "ambulance";`',
            sol: `type Light = "red" | "amber" | "green" | "blue";

function action(l: Light): string {
  switch (l) {
    case "red": return "stop";
    case "amber": return "get ready";
    case "green": return "go";
    case "blue": return "ambulance";
    default: {
      const missed: never = l;
      return missed;
    }
  }
}

console.log(action("blue"));` },
          { t: 'code', q: 'Write `charge`, which takes a `Delivery` and returns the cost: `standard` is 3, `next-day` is 6, and `collect` is 0. Use a `switch` with a `never` check in the `default`.',
            starter: `type Delivery = "standard" | "next-day" | "collect";
`,
            expect: '3\n6\n0',
            must: [[/switch\s*\(/, 'Use a `switch`.'], [/:\s*never\s*=/, 'Add the `never` check in the `default`.'], [/charge\s*\(\s*\w+\s*:\s*Delivery\s*\)\s*:\s*number/, 'Type it: `function charge(d: Delivery): number`.']],
            nudge: 'Three cases, then the `default` with the `never` check.',
            hint: '`switch (d) { case "standard": return 3; case "next-day": return 6; case "collect": return 0; default: { const missed: never = d; return missed; } }`. Then print it for all three.',
            sol: `type Delivery = "standard" | "next-day" | "collect";

function charge(d: Delivery): number {
  switch (d) {
    case "standard": return 3;
    case "next-day": return 6;
    case "collect": return 0;
    default: {
      const missed: never = d;
      return missed;
    }
  }
}

console.log(charge("standard"));
console.log(charge("next-day"));
console.log(charge("collect"));` }
        ]
      },
      {
        id: 'ts7l3', title: 'Build: an order’s journey', blurb: 'Three stages: describe an order, move it on, and follow it', build: true,
        steps: [
          { t: 'learn', h: 'Only the steps that make sense',
            md: 'An order is placed, then shipped with a tracking code, then delivered on a day. A discriminated union makes sure the tracking code only exists once it’s shipped, and the day only once it’s delivered.\n\nThe type is given. The build is the functions, in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write `describe`, which takes a `Status` and returns `Placed, waiting to go`, `On its way: ` and the tracking code, or `Delivered on ` and the day. Use a `switch`. Print it for a shipped order with tracking `RX42`.',
            starter: TS_ORDER0 + `\n`,
            expect: 'On its way: RX42',
            must: [[/describe\s*\(\s*\w+\s*:\s*Status\s*\)\s*:\s*string/, 'Type it: `function describe(s: Status): string`.'], [/switch\s*\(\s*\w+\.state\s*\)/, 'Switch on the tag: `switch (s.state)`.']],
            nudge: 'Three cases, one for each state.',
            hint: '`case "shipped": return "On its way: " + s.tracking;` and the same for the other two. Then `console.log(describe({ state: "shipped", tracking: "RX42" }));`.',
            sol: TS_ORDER1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `next`, which takes a `Status` and some `info`, and returns the following status: placed becomes shipped with the info as its tracking code, shipped becomes delivered with the info as its day, and delivered stays as it is. Print where a placed order is after two moves.',
            starter: TS_ORDER1 + `\n`,
            expect: 'On its way: RX42\nDelivered on Friday',
            must: [[/next\s*\(\s*\w+\s*:\s*Status\s*,\s*\w+\s*:\s*string\s*\)\s*:\s*Status/, 'Type it: `function next(s: Status, info: string): Status`.']],
            nudge: 'Each case returns a new object, with the next state and the info in the right property.',
            hint: '`case "placed": return { state: "shipped", tracking: info };` and so on. Then `const sent = next({ state: "placed" }, "RX42");` and `console.log(describe(next(sent, "Friday")));`.',
            sol: TS_ORDER2 },
          { t: 'code', carry: true, q: 'Stage 3. Follow an order from the start. Begin with a placed order, print it, then move it on once for each piece of info in `["RX42", "Friday", "Saturday"]`, printing it each time.',
            starter: TS_ORDER2 + `\n`,
            expect: 'On its way: RX42\nDelivered on Friday\nPlaced, waiting to go\nOn its way: RX42\nDelivered on Friday\nDelivered on Friday',
            must: [[/let\s+\w+\s*:\s*Status\s*=/, 'Keep the current status in a variable that can change: `let s: Status = { state: "placed" };`.'], [/for\s*\(/, 'Move it on in a loop.']],
            nudge: 'A delivered order stays delivered, so the last move changes nothing.',
            hint: '`let s: Status = { state: "placed" }; console.log(describe(s));` then `for (const info of steps) { s = next(s, info); console.log(describe(s)); }`.',
            sol: TS_ORDER3,
            why: 'There’s no way to build a shipped order without a tracking code, or to read a delivery day before it exists. The type makes the wrong states impossible to write down.' }
        ]
      }
    ]
  },
  {
    id: 'ts8', title: 'Generics',
    lessons: [
      {
        id: 'ts8l1', title: 'A function for any type', blurb: 'Type parameters: one function, many types, nothing lost',
        steps: [
          { t: 'learn', h: 'The same job for every type',
            md: '`first` should work on a list of anything. With `any` it would, but you’d lose the type of what comes back. A type parameter, written `<T>`, stands for whichever type the caller uses.\n\nCall it with numbers, and `T` is `number`. Call it with strings, and `T` is `string`. TypeScript works `T` out from the arguments.',
            code: `function first<T>(items: T[]): T | undefined {
  return items[0];
}

const n = first([3, 1, 2]);
const s = first(["tea", "jam"]);
console.log(n, s?.toUpperCase());` },
          { t: 'learn', h: 'Nothing lost', oops: true,
            md: 'Because `T` follows the argument, the result keeps its real type. `n` here is a `number | undefined`, so string methods are refused on it, just as they should be.',
            code: `function first<T>(items: T[]): T | undefined {
  return items[0];
}

const n = first([3, 1, 2]);
console.log(n?.toUpperCase());` },
          { t: 'choice', q: 'With `function wrap<T>(x: T): T[]`, what type does `wrap("hi")` have?',
            opts: ['`string[]`', '`T[]`', '`any[]`', '`string`'], a: 0,
            why: 'The argument is a string, so `T` is `string` for this call, and the result is `string[]`.' },
          { t: 'learn', h: 'Saying the type yourself',
            md: 'Usually TypeScript works `T` out. When there’s nothing to work it out from, such as an empty list, say it in angle brackets at the call.',
            code: `function makeList<T>(): T[] {
  return [];
}

const names = makeList<string>();
names.push("Ann");
console.log(names);` },
          { t: 'code', q: 'Write `last`, which takes a list of any type and returns its last item, or `undefined` for an empty list. Use a type parameter.',
            starter: `function last() {
}

console.log(last([4, 8, 15]));
console.log(last(["a", "b"]));
console.log(last([]));`,
            expect: '15\nb\nundefined',
            must: [[/last\s*<\s*(\w+)\s*>\s*\(\s*\w+\s*:\s*(\1\[\]|Array<\1>)\s*\)\s*:\s*(\1\s*\|\s*undefined|undefined\s*\|\s*\1)/, 'Type it with a type parameter: `function last<T>(items: T[]): T | undefined`.']],
            nudge: 'The last item is at `length - 1`, and reading past the end of an empty list gives `undefined`.',
            hint: '`function last<T>(items: T[]): T | undefined { return items[items.length - 1]; }`',
            sol: `function last<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}

console.log(last([4, 8, 15]));
console.log(last(["a", "b"]));
console.log(last([]));` },
          { t: 'code', q: 'Write `repeat`, which takes a value of any type and a count, and returns a list of that many copies.',
            starter: `function repeat() {
}

console.log(repeat("ho", 3));
console.log(repeat(0, 2));`,
            expect: "['ho', 'ho', 'ho']\n[0, 0]",
            must: [[/repeat\s*<\s*(\w+)\s*>\s*\(\s*\w+\s*:\s*\1\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*(\1\[\]|Array<\1>)/, 'Type it: `function repeat<T>(x: T, n: number): T[]`.']],
            nudge: 'Start with an empty list of `T`, and push the value `n` times.',
            hint: '`const out: T[] = []; for (let i = 0; i < n; i++) out.push(x); return out;`',
            sol: `function repeat<T>(x: T, n: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < n; i++) out.push(x);
  return out;
}

console.log(repeat("ho", 3));
console.log(repeat(0, 2));` }
        ]
      },
      {
        id: 'ts8l2', title: 'Generic types, and limits', blurb: 'Types with a parameter, and saying what a parameter must have',
        steps: [
          { t: 'learn', h: 'A type with a parameter',
            md: 'Types can have parameters too. `Box<T>` is a box holding a value of whatever type you name, with a `tag` to say what it is. You’ve used this all along: `Array<string>` and `Record<string, number>` are generic types.',
            code: `type Box<T> = { tag: string; value: T };

const age: Box<number> = { tag: "age", value: 31 };
const town: Box<string> = { tag: "town", value: "Ely" };
console.log(age.value + 1, town.value.length);` },
          { t: 'learn', h: 'Asking for something',
            md: 'Sometimes the function needs to know a little about `T`. `T extends HasLength` means any type, so long as it has what `HasLength` has: a numeric `length`. Strings, lists, and objects with a `length` all qualify.',
            code: `type HasLength = { length: number };

function longest<T extends HasLength>(a: T, b: T): T {
  return b.length > a.length ? b : a;
}

console.log(longest("pear", "banana"));
console.log(longest([1, 2], [3]));` },
          { t: 'learn', h: 'Outside the limit', oops: true,
            md: 'A number has no `length`, so it doesn’t meet the limit, and the call is refused. Without the limit, `b.length` inside the function would have been refused instead.',
            code: `type HasLength = { length: number };

function longest<T extends HasLength>(a: T, b: T): T {
  return b.length > a.length ? b : a;
}

console.log(longest(10, 200));` },
          { t: 'choice', q: 'Which call does `longest<T extends HasLength>` refuse?',
            opts: ['`longest(true, false)`', '`longest("a", "bb")`', '`longest([1], [2, 3])`', '`longest("", "x")`'], a: 0,
            why: 'Strings and lists have a `length`. A boolean doesn’t, so it doesn’t meet the limit.' },
          { t: 'code', q: 'Make a generic type `Pair<A, B>` with a `left` of type `A` and a `right` of type `B`. Use it for `p`, holding the name `Ann` and the score 31, then print them.',
            starter: `const p = { left: "Ann", right: 31 };
console.log(p.left, p.right);`,
            expect: 'Ann 31',
            must: [[/type\s+Pair\s*<\s*A\s*,\s*B\s*>\s*=\s*\{\s*left\s*:\s*A\s*[;,]\s*right\s*:\s*B\s*;?\s*\}/, 'Define `type Pair<A, B> = { left: A; right: B };`.'], [/p\s*:\s*Pair\s*<\s*string\s*,\s*number\s*>/, 'Give `p` the type `Pair<string, number>`.']],
            nudge: 'Two type parameters, separated by a comma.',
            hint: '`type Pair<A, B> = { left: A; right: B };` then `const p: Pair<string, number> = { left: "Ann", right: 31 };`.',
            sol: `type Pair<A, B> = { left: A; right: B };

const p: Pair<string, number> = {
  left: "Ann", right: 31,
};
console.log(p.left, p.right);` },
          { t: 'code', q: 'Write `shortest`, which takes a list of things that have a `length`, and returns the one with the smallest. Use a type parameter with a limit.',
            starter: `type HasLength = { length: number };

function shortest() {
}

console.log(shortest(["kiwi", "fig", "plum"]));
console.log(shortest([[1, 2, 3], [4]]));`,
            expect: "fig\n[4]",
            must: [[/shortest\s*<\s*(\w+)\s+extends\s*(HasLength|\{\s*length\s*:\s*number\s*;?\s*\})\s*>\s*\(\s*\w+\s*:\s*(\1\[\]|Array<\1>)\s*\)\s*:\s*\1\b/, 'Limit the type parameter, and use it: `function shortest<T extends HasLength>(items: T[]): T`.']],
            nudge: 'Keep the shortest so far, starting with the first item.',
            hint: '`function shortest<T extends HasLength>(items: T[]): T`, then `let best = items[0]; for (const x of items) if (x.length < best.length) best = x; return best;`',
            sol: `type HasLength = { length: number };

function shortest<T extends HasLength>(items: T[]): T {
  let best = items[0];
  for (const x of items) {
    if (x.length < best.length) best = x;
  }
  return best;
}

console.log(shortest(["kiwi", "fig", "plum"]));
console.log(shortest([[1, 2, 3], [4]]));` }
        ]
      },
      {
        id: 'ts8l3', title: 'Build: a stack for anything', blurb: 'Three stages: push and pop, peek and size, and an undo list', build: true,
        steps: [
          { t: 'learn', h: 'Last in, first out',
            md: 'A stack is a pile: you add to the top, and take from the top. Undo works this way, and so does the Back button in a browser.\n\nThis build writes a stack for any type, with generic functions. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make a type `Stack<T>`, an object with a list of `items`. Write `push`, which adds an item to the top, and `pop`, which takes one off and returns it, or `undefined` if the stack is empty. Run the lines in the hint.',
            starter: '',
            expect: 'red 1',
            must: [[/type\s+Stack\s*<\s*T\s*>\s*=\s*\{\s*items\s*:\s*(T\[\]|Array<T>)\s*;?\s*\}/, 'Define `type Stack<T> = { items: T[] };`.'], [/push\s*<\s*T\s*>\s*\(\s*\w+\s*:\s*Stack\s*<\s*T\s*>\s*,\s*\w+\s*:\s*T\s*\)/, 'Type `push`: `function push<T>(s: Stack<T>, item: T): void`.'], [/pop\s*<\s*T\s*>\s*\(\s*\w+\s*:\s*Stack\s*<\s*T\s*>\s*\)\s*:\s*(T\s*\|\s*undefined|undefined\s*\|\s*T)/, 'Type `pop`: `function pop<T>(s: Stack<T>): T | undefined`.']],
            nudge: 'A list already has `push` and `pop`, which work at its end. The end of the list is the top of the stack.',
            hint: '`s.items.push(item);` and `return s.items.pop();`. Then `const plates: Stack<string> = { items: [] };`, push `"blue"` and `"red"`, and `console.log(pop(plates), plates.items.length);`.',
            sol: TS_STACK1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `peek`, which returns the top item without taking it off, and `size`, which returns how many there are. Try them on a `Stack<number>` holding 3 and 9.',
            starter: TS_STACK1 + `\n`,
            expect: 'red 1\n9 2',
            must: [[/peek\s*<\s*T\s*>\s*\(\s*\w+\s*:\s*Stack\s*<\s*T\s*>\s*\)\s*:\s*(T\s*\|\s*undefined|undefined\s*\|\s*T)/, 'Type `peek`: `function peek<T>(s: Stack<T>): T | undefined`.'], [/size\s*<\s*T\s*>\s*\(\s*\w+\s*:\s*Stack\s*<\s*T\s*>\s*\)\s*:\s*number/, 'Type `size`: `function size<T>(s: Stack<T>): number`.']],
            nudge: 'The top is the last item in the list.',
            hint: '`return s.items[s.items.length - 1];` and `return s.items.length;`. Then `const nums: Stack<number> = { items: [3, 9] };` and `console.log(peek(nums), size(nums));`.',
            sol: TS_STACK2 },
          { t: 'code', carry: true, q: 'Stage 3. Use a `Stack<string>` as an undo list. Push the words `Hello`, `there` and `world`, then undo once: pop a word and print `Undid: ` with it. Finally print what’s left, joined with spaces.',
            starter: TS_STACK2 + `\n`,
            expect: 'red 1\n9 2\nUndid: world\nHello there',
            must: [[/:\s*Stack\s*<\s*string\s*>\s*=\s*\{\s*items\s*:\s*\[\s*\]\s*\}/, 'Make an empty `Stack<string>` for the undo list.'], [/\?\?/, '`pop` might give `undefined`, so use `??` when you print it.']],
            nudge: 'A loop pushes the three words. Then one `pop`.',
            hint: '`for (const word of ["Hello", "there", "world"]) push(undo, word);`, then `const gone = pop(undo);`, `console.log("Undid:", gone ?? "nothing");` and `console.log(undo.items.join(" "));`.',
            sol: TS_STACK3,
            why: 'That completes Level 2. Missing values that can’t be forgotten, records, unions that tag themselves, and generics that work for any type without losing it. Level 3 brings classes, types made from other types, and data from outside.' }
        ]
      }
    ]
  }
);
