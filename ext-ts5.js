/* TypeScript, Level 5, Expert (units ts17 to ts20): types that can't be mixed up (brands and assertion functions), types that go
   all the way down (recursive types, deep helpers), waiting done properly (allSettled, time limits, retries), and code that lasts
   (tests, type tests with @ts-expect-error, changing code with the compiler's help), ending in a validator that knows its types.
   The same rules as Levels 1 to 4: \` and \${ for TypeScript's own backticks inside these strings. */
var TS_WAIT = `const wait = (ms: number) =>
  new Promise<void>(done => setTimeout(done, ms));
`;
var TS_PRICE = TS_WAIT + `
async function price(item: string): Promise<number> {
  await wait(10);
  if (item === "jam") throw new Error("No price for jam");
  return item.length;
}
`;
var TS_LIMIT = TS_WAIT + `
function timeout(ms: number): Promise<never> {
  return new Promise((_, fail) =>
    setTimeout(() => fail(new Error("Too slow")), ms)
  );
}
`;
var TS_FOLDER = `type Folder = { name: string; folders: Folder[] };

const home: Folder = {
  name: "home",
  folders: [
    { name: "photos", folders: [] },
    { name: "work", folders: [
      { name: "2026", folders: [] }
    ] }
  ]
};
`;
var TS_SETTINGS = `type Settings = {
  theme: string;
  sound: { on: boolean; volume: number };
};
`;
var TS_DEEP = `type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? DeepPartial<T[K]>
    : T[K];
};

` + TS_SETTINGS;
var TS_MON1 = `type Pence = number & { readonly brand: "Pence" };

function pence(n: number): Pence {
  if (!Number.isInteger(n)) {
    throw new Error("Not whole pence: " + n);
  }
  return n as Pence;
}

console.log(pence(250));
try {
  pence(2.5);
} catch (e) {
  console.log((e as Error).message);
}
`;
var TS_MON2 = TS_MON1 + `
function total(items: Pence[]): Pence {
  let sum = 0;
  for (const p of items) sum += p;
  return pence(sum);
}

function pounds(p: Pence): string {
  return "£" + (p / 100).toFixed(2);
}

console.log(pounds(total([pence(250), pence(99)])));
`;
var TS_MON3 = TS_MON2 + `
function discount(p: Pence, percent: number): Pence {
  return pence(Math.round(p * (100 - percent) / 100));
}

const bill = total([pence(250), pence(99)]);
console.log(pounds(discount(bill, 10)));
`;
var TS_MENU0 = `const menu: Entry[] = [
  { kind: "link", label: "Home", path: "/" },
  { kind: "group", label: "Shop", items: [
    { kind: "link", label: "Tea", path: "/tea" },
    { kind: "group", label: "Gifts", items: [
      { kind: "link", label: "Mugs", path: "/mugs" }
    ] }
  ] },
  { kind: "link", label: "About", path: "/about" }
];
console.log(menu.length);
`;
var TS_MENU1 = `type Entry =
  | { kind: "link"; label: string; path: string }
  | { kind: "group"; label: string; items: Entry[] };

` + TS_MENU0;
var TS_MENU2 = TS_MENU1 + `
function show(items: Entry[], indent: string): void {
  for (const e of items) {
    console.log(indent + e.label);
    if (e.kind === "group") show(e.items, indent + "  ");
  }
}

show(menu, "");
`;
var TS_MENU3 = TS_MENU2 + `
function find(items: Entry[], path: string): string[] | null {
  for (const e of items) {
    if (e.kind === "link" && e.path === path) return [e.label];
    if (e.kind === "group") {
      const rest = find(e.items, path);
      if (rest) return [e.label, ...rest];
    }
  }
  return null;
}

console.log(find(menu, "/mugs")?.join(" > "));
console.log(find(menu, "/nope"));
`;
var TS_USERS = TS_WAIT + `
type User = { id: number; name: string };
const tries: Record<number, number> = {};

// 1 answers. 2 is busy twice first. 3 is slow. 4 doesn't exist.
async function getUser(id: number): Promise<User> {
  tries[id] = (tries[id] ?? 0) + 1;
  await wait(id === 3 ? 500 : 10);
  if (id === 2 && tries[id] < 3) throw new Error("busy");
  if (id === 4) throw new Error("no such user");
  return { id, name: ["", "Ann", "Bo", "Cy"][id] };
}
`;
var TS_CF1 = TS_USERS + `
async function retry<T>(
  job: () => Promise<T>,
  times: number
): Promise<T> {
  let last: unknown;
  for (let i = 1; i <= times; i++) {
    try {
      return await job();
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

async function main() {
  const bo = await retry(() => getUser(2), 3);
  console.log(bo.name);
}
main();
`;
var TS_CF2 = TS_CF1.replace(`async function main() {
  const bo = await retry(() => getUser(2), 3);
  console.log(bo.name);
}
main();
`, `function timeout(ms: number): Promise<never> {
  return new Promise((_, fail) =>
    setTimeout(() => fail(new Error("Too slow")), ms)
  );
}

function withLimit<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, timeout(ms)]);
}

function careful(id: number): Promise<User> {
  return retry(() => withLimit(getUser(id), 100), 3);
}

async function main() {
  const bo = await retry(() => getUser(2), 3);
  console.log(bo.name);
  const ann = await careful(1);
  console.log(ann.name);
}
main();
`);
var TS_CF3 = TS_CF2.replace(`  const ann = await careful(1);
  console.log(ann.name);
}`, `  const ann = await careful(1);
  console.log(ann.name);
  const results = await Promise.allSettled(
    [1, 2, 3, 4].map(careful)
  );
  for (const r of results) {
    if (r.status === "fulfilled") console.log(r.value.name);
    else console.log("failed: " + (r.reason as Error).message);
  }
}`);
var TS_VAL1 = `type Check<T> = (value: unknown) => T;

const text: Check<string> = v => {
  if (typeof v !== "string") throw new Error("Expected text");
  return v;
};

const num: Check<number> = v => {
  if (typeof v !== "number") throw new Error("Expected a number");
  return v;
};

console.log(text("Ann"));
try {
  num("7");
} catch (e) {
  console.log((e as Error).message);
}
`;
var TS_VAL2 = TS_VAL1 + `
function object<S extends Record<string, Check<unknown>>>(
  shape: S
): Check<{ [K in keyof S]: ReturnType<S[K]> }> {
  return v => {
    if (typeof v !== "object" || v === null) {
      throw new Error("Expected an object");
    }
    const out: Record<string, unknown> = {};
    for (const k in shape) {
      out[k] = shape[k]((v as Record<string, unknown>)[k]);
    }
    return out as { [K in keyof S]: ReturnType<S[K]> };
  };
}

const person = object({ name: text, age: num });
const bo = person(JSON.parse('{"name":"Bo","age":41}'));
console.log(bo.age + 1);
`;
var TS_VAL3 = TS_VAL2 + `
type Infer<C> = C extends Check<infer T> ? T : never;
type Person = Infer<typeof person>;

function greet(p: Person): string {
  return "Hello, " + p.name + ", " + p.age;
}

console.log(greet(bo));
try {
  person(JSON.parse('{"name":"Cy"}'));
} catch (e) {
  console.log((e as Error).message);
}
`;

COURSE_TS.units.push(
  {
    id: 'ts17', title: 'Types that can’t be mixed up',
    lessons: [
      {
        id: 'ts17l1', title: 'Brands', blurb: 'Two numbers that TypeScript keeps apart',
        steps: [
          { t: 'learn', h: 'Same type, different meaning',
            md: 'Pence and pounds are both `number`, so TypeScript can’t tell them apart. Passing pounds to a function that wants pence is a bug it lets straight through.\n\nHere `pounds` holds 100 pounds, and the customer is charged £1.',
            code: `function charge(pence: number): string {
  return "Charged £" + (pence / 100).toFixed(2);
}

const pounds = 100;
console.log(charge(pounds));` },
          { t: 'learn', h: 'A brand',
            md: 'A brand is a made-up property added to a type: `number & { readonly brand: "Pence" }`. No real number has it, so a plain number no longer fits. The way to get a `Pence` is through a function that says so, with `as`.\n\nThe brand exists only while TypeScript checks. When the code runs, a `Pence` is an ordinary number.',
            code: `type Pence = number & { readonly brand: "Pence" };

function pence(n: number): Pence {
  return n as Pence;
}

function charge(p: Pence): string {
  return "Charged £" + (p / 100).toFixed(2);
}

console.log(charge(pence(250)));` },
          { t: 'learn', h: 'A plain number is refused', oops: true,
            md: 'Now the mistake doesn’t get as far as running. A number has to go through `pence` first, which makes whoever writes the call stop and think about what it is.',
            code: `type Pence = number & { readonly brand: "Pence" };

function charge(p: Pence): string {
  return "Charged £" + (p / 100).toFixed(2);
}

const pounds = 100;
console.log(charge(pounds));` },
          { t: 'choice', q: 'Why does a plain `number` not fit the type `Pence`?',
            opts: ['It has no `brand` property, which `Pence` asks for', 'Brands only accept whole numbers', '`Pence` is a class, so it needs `new`', 'TypeScript refuses numbers over 99'], a: 0,
            why: 'The `&` means a `Pence` must be a number and have the brand. Only `as` can claim that, so only the function that makes one does.' },
          { t: 'learn', h: 'Doing sums',
            md: 'Adding two `Pence` gives a plain `number`, because `+` knows nothing about brands. A function that does the adding can put the brand back, so a total stays in pence.',
            code: `type Pence = number & { readonly brand: "Pence" };
const pence = (n: number) => n as Pence;

function add(a: Pence, b: Pence): Pence {
  return pence(a + b);
}

console.log(add(pence(250), pence(99)));` },
          { t: 'code', q: 'Make two brands, `Metres` and `Feet`, each with a function that makes one. Write `toMetres`, which turns `Feet` into `Metres` (a foot is 0.3048 metres), so that `climb` gets the height in metres.',
            starter: `function climb(height: Metres): string {
  return "Climbing " + height.toFixed(1) + " m";
}

const hill = feet(1000);
console.log(climb(toMetres(hill)));`,
            expect: 'Climbing 304.8 m',
            must: [[/type\s+Metres\s*=\s*number\s*&/, 'Make `Metres` a brand: `type Metres = number & { readonly brand: "Metres" };`.'], [/type\s+Feet\s*=\s*number\s*&/, 'Make `Feet` a brand of its own.'], [/:\s*"Metres"/, 'Give `Metres` the brand `"Metres"`.'], [/:\s*"Feet"/, 'Give `Feet` a different brand, `"Feet"`, so the two can’t be swapped.'], [/\(\s*\w+\s*:\s*Feet\s*\)\s*:\s*Metres/, 'Type `toMetres` as taking `Feet` and giving `Metres`.']],
            nudge: 'Two brands, two making functions, and `toMetres` multiplies, then brands the answer as `Metres`.',
            hint: '`type Metres = number & { readonly brand: "Metres" };`, the same for `Feet`, `const metres = (n: number) => n as Metres;`, the same for `feet`, then `function toMetres(f: Feet): Metres { return metres(f * 0.3048); }`.',
            sol: `type Metres = number & { readonly brand: "Metres" };
type Feet = number & { readonly brand: "Feet" };
const metres = (n: number) => n as Metres;
const feet = (n: number) => n as Feet;

function toMetres(f: Feet): Metres {
  return metres(f * 0.3048);
}

function climb(height: Metres): string {
  return "Climbing " + height.toFixed(1) + " m";
}

const hill = feet(1000);
console.log(climb(toMetres(hill)));` }
        ]
      },
      {
        id: 'ts17l2', title: 'Checked on the way in', blurb: 'A brand that means the value has passed a check',
        steps: [
          { t: 'learn', h: 'A brand with a promise',
            md: 'A brand can mean more than “this is pence”. `Email` can mean “this string has been checked”. The function that makes one checks first, and throws if the check fails, so every `Email` anywhere in the program has passed.',
            code: `type Email = string & { readonly brand: "Email" };

function email(s: string): Email {
  if (!s.includes("@")) {
    throw new Error("Not an email: " + s);
  }
  return s as Email;
}

console.log(email("ann@example.com"));
try {
  email("ann.example.com");
} catch (e) {
  console.log((e as Error).message);
}` },
          { t: 'learn', h: 'Checked once, trusted after',
            md: 'Functions that take an `Email` don’t check again. They can’t be handed an unchecked string, so the check lives in one place instead of twenty.',
            code: `type Email = string & { readonly brand: "Email" };

function email(s: string): Email {
  if (!s.includes("@")) throw new Error("Bad: " + s);
  return s as Email;
}

function welcome(to: Email): string {
  return "Welcome mail sent to " + to;
}

console.log(welcome(email("bo@example.com")));` },
          { t: 'choice', q: 'A function takes an `Email`. Why doesn’t it need to check the address again?',
            opts: ['Only `email()` makes one, and it checks first', 'TypeScript checks the address as the program runs', 'An `Email` can never contain a space', 'Brands check themselves each time they’re used'], a: 0,
            why: 'TypeScript checks that the value came through `email()`. The function checks the address itself, once.' },
          { t: 'learn', h: 'Assertion functions',
            md: 'Sometimes you want to check a value you already have, and carry on with the same variable. An assertion function returns nothing, and its return type says what’s true if it didn’t throw: `asserts s is Email`. After the call, TypeScript treats `s` as an `Email`.',
            code: `type Email = string & { readonly brand: "Email" };

function assertEmail(s: string): asserts s is Email {
  if (!s.includes("@")) throw new Error("Bad: " + s);
}

function welcome(to: Email): string {
  return "Welcome, " + to;
}

const typed: string = "cy@example.com";
assertEmail(typed);
console.log(welcome(typed));` },
          { t: 'learn', h: 'Before the check', oops: true,
            md: 'Use the value before the assertion, and TypeScript still sees a plain `string`, and refuses it.',
            code: `type Email = string & { readonly brand: "Email" };

function assertEmail(s: string): asserts s is Email {
  if (!s.includes("@")) throw new Error("Bad: " + s);
}

function welcome(to: Email): string {
  return "Welcome, " + to;
}

const typed: string = "cy@example.com";
console.log(welcome(typed));
assertEmail(typed);` },
          { t: 'choice', q: 'What does the return type `asserts n is Positive` promise?',
            opts: ['If the function returns at all, `n` is a `Positive` from then on', 'The function returns `true` when `n` is positive', 'TypeScript will check that `n` is positive itself', '`n` is turned into a `Positive` and returned'], a: 0,
            why: 'The function either throws or returns, and returning is the promise. Writing the check inside is up to you.' },
          { t: 'code', q: 'Write the brand `Positive`, and an assertion function `assertPositive(n: number): asserts n is Positive`, which throws an `Error` with the message `Not positive: ` and the number when `n` is nought or below. Check `qty` with it before `order` uses it.',
            starter: `function order(qty: Positive): string {
  return "Ordered " + qty;
}

const qty: number = 3;
console.log(order(qty));`,
            expect: 'Ordered 3',
            must: [[/type\s+Positive\s*=\s*number\s*&/, 'Make `Positive` a brand: `type Positive = number & { readonly brand: "Positive" };`.'], [/assertPositive\s*\(\s*(\w+)\s*:\s*number\s*\)\s*:\s*asserts\s+\1\s+is\s+Positive/, 'Type it `assertPositive(n: number): asserts n is Positive`.'], [/assertPositive\s*\(\s*qty\s*\)/, 'Call `assertPositive(qty)` before `order(qty)`.'], [/<=\s*0|<\s*1|>\s*0/, 'Throw when `n` is nought or below: `if (n <= 0) throw …`.']],
            nudge: 'The function body only throws, or doesn’t. The return type does the rest.',
            hint: '`function assertPositive(n: number): asserts n is Positive { if (n <= 0) throw new Error("Not positive: " + n); }`, then `assertPositive(qty);` on the line before the `console.log`.',
            sol: `type Positive = number & { readonly brand: "Positive" };

function assertPositive(n: number): asserts n is Positive {
  if (n <= 0) throw new Error("Not positive: " + n);
}

function order(qty: Positive): string {
  return "Ordered " + qty;
}

const qty: number = 3;
assertPositive(qty);
console.log(order(qty));` }
        ]
      },
      {
        id: 'ts17l3', title: 'Build: money that adds up', blurb: 'Three stages: whole pence, totals, and a discount', build: true,
        steps: [
          { t: 'learn', h: 'A till that can’t mix money up',
            md: 'Money is the classic place for brands. This build keeps every amount as whole pence, as a brand, so pounds and pence can’t be confused, and no amount gets in without being checked.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make the brand `Pence`, and a function `pence(n: number): Pence` that throws an `Error` with the message `Not whole pence: ` and the number if `n` isn’t a whole number. Print `pence(250)`, then try `pence(2.5)` inside `try`, and print the error’s message.',
            starter: '',
            expect: '250\nNot whole pence: 2.5',
            must: [[/type\s+Pence\s*=\s*number\s*&/, 'Start with `type Pence = number & { readonly brand: "Pence" };`.'], [/function\s+pence\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*Pence/, 'Type it `function pence(n: number): Pence`.'], [/Number\.isInteger|%\s*1|Math\.(round|floor|trunc)/, 'Check that it’s whole, with `Number.isInteger(n)`.']],
            nudge: '`Number.isInteger(2.5)` is `false`.',
            hint: '`if (!Number.isInteger(n)) throw new Error("Not whole pence: " + n); return n as Pence;`. Then `console.log(pence(250));`, and the `try` around `pence(2.5)`, with `console.log((e as Error).message)` in its `catch`.',
            sol: TS_MON1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `total(items: Pence[]): Pence`, which adds them up and keeps the brand, and `pounds(p: Pence): string`, which writes an amount as pounds, such as `£3.49`. Print the total of 250 and 99 pence, in pounds.',
            starter: TS_MON1,
            expect: '250\nNot whole pence: 2.5\n£3.49',
            must: [[/function\s+total\s*\(\s*\w+\s*:\s*Pence\s*\[\s*\]\s*\)\s*:\s*Pence/, 'Type it `total(items: Pence[]): Pence`.'], [/function\s+pounds\s*\(\s*\w+\s*:\s*Pence\s*\)\s*:\s*string/, 'Type it `pounds(p: Pence): string`.']],
            nudge: 'Add them up as plain numbers, then hand the sum to `pence`.',
            hint: '`let sum = 0; for (const p of items) sum += p; return pence(sum);`. For pounds: `return "£" + (p / 100).toFixed(2);`.',
            sol: TS_MON2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `discount(p: Pence, percent: number): Pence`, which takes off a percentage and rounds to whole pence, so that it never throws. Print the same total after 10 per cent off.',
            starter: TS_MON2,
            expect: '250\nNot whole pence: 2.5\n£3.49\n£3.14',
            must: [[/function\s+discount\s*\(\s*\w+\s*:\s*Pence\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*Pence/, 'Type it `discount(p: Pence, percent: number): Pence`.'], [/Math\.round/, 'Round to whole pence with `Math.round`, so `pence` never sees a fraction.']],
            nudge: '10 per cent off leaves 90 per cent: `p * 90 / 100`, rounded.',
            hint: '`return pence(Math.round(p * (100 - percent) / 100));`, then `console.log(pounds(discount(total([pence(250), pence(99)]), 10)));`.',
            sol: TS_MON3,
            why: 'Every amount is whole pence, checked once, when it’s made. Try `pounds(349)`: a plain number is refused, so nobody can pass pounds by mistake.' }
        ]
      }
    ]
  },
  {
    id: 'ts18', title: 'Types that go all the way down',
    lessons: [
      {
        id: 'ts18l1', title: 'Types that contain themselves', blurb: 'Trees, and the shape of any JSON',
        steps: [
          { t: 'learn', h: 'A type inside itself',
            md: 'A folder holds other folders, which hold more of the same. A type can say that by naming itself: a `Folder` has a list of `Folder`s inside it. It doesn’t go round for ever, because a list can be empty, and that’s where it stops.',
            code: TS_FOLDER + `console.log(home.folders[1].folders[0].name);` },
          { t: 'learn', h: 'A function to match',
            md: 'Data shaped like a tree is walked by a function that calls itself: deal with this folder, then do the same for each one inside it. The type and the function have the same shape.',
            code: TS_FOLDER + `
function count(f: Folder): number {
  let n = 1;
  for (const inner of f.folders) n += count(inner);
  return n;
}

console.log(count(home));` },
          { t: 'choice', q: 'Why can `type Folder = { name: string; folders: Folder[] }` name itself without going on for ever?',
            opts: ['A list can be empty, so a folder can end there', 'TypeScript stops after ten levels', 'Every folder must hold exactly one more', 'Types aren’t checked inside lists'], a: 0,
            why: 'Each folder may hold none. The data stops wherever a list is empty, and the type allows that at every level.' },
          { t: 'learn', h: 'Any JSON at all',
            md: 'JSON is a tree too. A value is text, a number, true or false, null, a list of values, or an object of values. That sentence is the type, word for word.',
            code: `type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };

const saved: Json = {
  name: "Ann",
  scores: [3, 9, null],
  settings: { dark: true }
};
console.log(JSON.stringify(saved));` },
          { t: 'learn', h: 'Not JSON', oops: true,
            md: 'A function isn’t JSON, and `Json` refuses it, however deep it’s tucked away.',
            code: `type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json };

const saved: Json = {
  name: "Ann",
  settings: { greet: () => "hi" }
};
console.log(JSON.stringify(saved));` },
          { t: 'code', q: 'Write `depth(f: Folder): number`, which counts the levels of a tree: 1 for a folder with nothing inside, and otherwise one more than its deepest folder. Print the depth of `home`.',
            starter: TS_FOLDER + `
console.log(depth(home));`,
            expect: '3',
            must: [[/function\s+depth\s*\(\s*\w+\s*:\s*Folder\s*\)\s*:\s*number/, 'Type it `depth(f: Folder): number`.']],
            mustNot: [[/return\s+3\s*;/, 'Work the depth out from the folders, rather than writing 3.']],
            nudge: 'Keep the deepest of the inner folders’ depths with `Math.max`, then add 1.',
            hint: '`let deepest = 0; for (const inner of f.folders) deepest = Math.max(deepest, depth(inner)); return deepest + 1;`',
            sol: TS_FOLDER + `
function depth(f: Folder): number {
  let deepest = 0;
  for (const inner of f.folders) {
    deepest = Math.max(deepest, depth(inner));
  }
  return deepest + 1;
}

console.log(depth(home));` }
        ]
      },
      {
        id: 'ts18l2', title: 'Deep types', blurb: 'Readonly and Partial, all the way down',
        steps: [
          { t: 'learn', h: 'Only the top level',
            md: '`Readonly<T>` and `Partial<T>` only change the top level of a type. Inside, a nested object can be changed as freely as ever.',
            code: TS_SETTINGS + `
const s: Readonly<Settings> = {
  theme: "dark",
  sound: { on: true, volume: 5 }
};
s.sound.volume = 11;
console.log(s.sound.volume);` },
          { t: 'learn', h: 'Readonly all the way down',
            md: 'A mapped type that uses itself goes all the way down. For each key: if the value is an object, make that deeply read-only too, and otherwise, just read-only.',
            code: `type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends object
    ? DeepReadonly<T[K]>
    : T[K];
};

` + TS_SETTINGS + `
const s: DeepReadonly<Settings> = {
  theme: "dark",
  sound: { on: true, volume: 5 }
};
console.log(s.sound.volume);` },
          { t: 'learn', h: 'Refused, however deep', oops: true,
            md: 'Now the change inside `sound` is refused as well.',
            code: `type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends object
    ? DeepReadonly<T[K]>
    : T[K];
};

` + TS_SETTINGS + `
const s: DeepReadonly<Settings> = {
  theme: "dark",
  sound: { on: true, volume: 5 }
};
s.sound.volume = 11;` },
          { t: 'choice', q: 'In `DeepReadonly<T>`, what does `T[K] extends object ? DeepReadonly<T[K]> : T[K]` do?',
            opts: ['Goes down into objects, and leaves plain values alone', 'Turns every value it finds into an object', 'Stops going down at the first object it finds', 'Copies each object so that it can’t change'], a: 0,
            why: 'For each property it asks one question. An object gets the same treatment again, a level down, and a string or number is left as it is.' },
          { t: 'learn', h: 'Partial, deep',
            md: 'The same trick with `?` makes a type where any part, at any depth, can be left out. It suits changes to settings: send only what changed.',
            code: TS_DEEP + `
const change: DeepPartial<Settings> = {
  sound: { volume: 2 }
};
console.log(JSON.stringify(change));` },
          { t: 'code', q: 'Write `merge(s: Settings, c: DeepPartial<Settings>): Settings`, which gives back new settings with the changes made, inside `sound` too. The original mustn’t change.',
            starter: TS_DEEP + `
const base: Settings = {
  theme: "dark",
  sound: { on: true, volume: 5 }
};

const next = merge(base, { sound: { volume: 2 } });
console.log(JSON.stringify(next));
console.log(base.sound.volume);`,
            expect: '{"theme":"dark","sound":{"on":true,"volume":2}}\n5',
            must: [[/merge\s*\(\s*\w+\s*:\s*Settings\s*,\s*\w+\s*:\s*DeepPartial\s*<\s*Settings\s*>\s*\)\s*:\s*Settings/, 'Type it `merge(s: Settings, c: DeepPartial<Settings>): Settings`.'], [/\.\.\.\s*\w+\.sound|Object\.assign\s*\(/, 'Spread both `sound` objects into a new one, so the change goes inside it.']],
            mustNot: [[/\.sound\.\w+\s*=[^=]/, 'Make new objects with `...`, rather than changing `sound` in place.']],
            nudge: 'Spread the whole settings, then the changes, then build `sound` again from both.',
            hint: '`return { ...s, ...c, sound: { ...s.sound, ...c.sound } };`',
            sol: TS_DEEP + `
function merge(
  s: Settings,
  c: DeepPartial<Settings>
): Settings {
  return { ...s, ...c, sound: { ...s.sound, ...c.sound } };
}

const base: Settings = {
  theme: "dark",
  sound: { on: true, volume: 5 }
};

const next = merge(base, { sound: { volume: 2 } });
console.log(JSON.stringify(next));
console.log(base.sound.volume);` }
        ]
      },
      {
        id: 'ts18l3', title: 'Build: a menu tree', blurb: 'Three stages: the type, the whole menu, and a route to any page', build: true,
        steps: [
          { t: 'learn', h: 'A menu is a tree',
            md: 'A site’s menu has links, and groups that open into more entries, which can hold groups of their own. One recursive type describes the lot, and functions with the same shape can print it and search it.\n\nThis build has three stages, and your code carries over.' },
          { t: 'code', q: 'Stage 1. Write the type `Entry`: either a link, `{ kind: "link"; label: string; path: string }`, or a group, `{ kind: "group"; label: string; items: Entry[] }`, so that the menu below type-checks.',
            starter: TS_MENU0,
            expect: '3',
            must: [[/type\s+Entry\s*=/, 'Start with `type Entry =`.'], [/kind\s*:\s*"group"[^}]*items\s*:\s*Entry\s*\[\s*\]/, 'A group’s `items` is `Entry[]`: the type names itself.']],
            nudge: 'A union of two object types, each with its own `kind`.',
            hint: '`type Entry = | { kind: "link"; label: string; path: string } | { kind: "group"; label: string; items: Entry[] };`',
            sol: TS_MENU1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `show(items: Entry[], indent: string): void`, which prints each label on its own line, with two more spaces of indent for each level down. Print the whole menu.',
            starter: TS_MENU1,
            expect: '3\nHome\nShop\n  Tea\n  Gifts\n    Mugs\nAbout',
            must: [[/function\s+show\s*\(\s*\w+\s*:\s*Entry\s*\[\s*\]\s*,\s*\w+\s*:\s*string\s*\)/, 'Type it `show(items: Entry[], indent: string)`.']],
            nudge: 'Print the label, and when the entry is a group, call `show` on its items with a longer indent.',
            hint: '`for (const e of items) { console.log(indent + e.label); if (e.kind === "group") show(e.items, indent + "  "); }`, then `show(menu, "");`.',
            sol: TS_MENU2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `find(items: Entry[], path: string): string[] | null`, which gives the labels on the way to the link with that path, or `null` if there isn’t one. Print the route to /mugs joined with ` > `, then what it gives for /nope.',
            starter: TS_MENU2,
            expect: '3\nHome\nShop\n  Tea\n  Gifts\n    Mugs\nAbout\nShop > Gifts > Mugs\nnull',
            must: [[/function\s+find\s*\(\s*\w+\s*:\s*Entry\s*\[\s*\]\s*,\s*\w+\s*:\s*string\s*\)\s*:\s*string\s*\[\s*\]\s*\|\s*null/, 'Type it `find(items: Entry[], path: string): string[] | null`.']],
            nudge: 'A matching link gives `[its label]`. A group asks its items, and if they found it, puts its own label in front.',
            hint: 'In the loop: `if (e.kind === "link" && e.path === path) return [e.label];` and `if (e.kind === "group") { const rest = find(e.items, path); if (rest) return [e.label, ...rest]; }`. After it, `return null;`.',
            sol: TS_MENU3,
            why: 'A type that names itself, and functions that follow its shape. Checking `kind` is what lets TypeScript know that `e.items` is there, at every level.' }
        ]
      }
    ]
  },
  {
    id: 'ts19', title: 'Waiting, done properly',
    lessons: [
      {
        id: 'ts19l1', title: 'All, or all settled', blurb: 'Waiting for several things, when some may fail',
        steps: [
          { t: 'learn', h: 'One failure stops the lot',
            md: '`Promise.all` waits for every promise and gives back every answer. But if one fails, the whole thing fails, and the answers that did arrive are lost.',
            code: TS_PRICE + `
async function main() {
  try {
    const all = await Promise.all(
      ["tea", "jam", "milk"].map(price)
    );
    console.log(all);
  } catch (e) {
    console.log("Failed: " + (e as Error).message);
  }
}
main();` },
          { t: 'learn', h: 'Every result, good or bad',
            md: '`Promise.allSettled` waits for all of them, and fails for none. Each result says how it went: `status` is `"fulfilled"`, with a `value`, or `"rejected"`, with a `reason`.\n\nIts type, `PromiseSettledResult<number>`, is a union with a tag, like the ones in Level 2, so checking `status` tells TypeScript which kind it is.',
            code: TS_PRICE + `
async function main() {
  const results = await Promise.allSettled(
    ["tea", "jam", "milk"].map(price)
  );
  for (const r of results) {
    if (r.status === "fulfilled") console.log("ok", r.value);
    else console.log("failed", String(r.reason));
  }
}
main();` },
          { t: 'learn', h: 'Check the status first', oops: true,
            md: 'Only a fulfilled result has a `value`. Reach for it without checking `status`, and TypeScript refuses, because the result might be the other kind.',
            code: TS_PRICE + `
async function main() {
  const results = await Promise.allSettled(
    ["tea", "jam", "milk"].map(price)
  );
  console.log(results[0].value);
}
main();` },
          { t: 'choice', q: 'Four prices are fetched with `Promise.allSettled`, and one fails. What comes back?',
            opts: ['Four results: three fulfilled, one rejected', 'Three values, with the failure dropped', 'An error, and no values at all', 'Four values, with `undefined` for the failure'], a: 0,
            why: 'Every promise gets a result in its own place, in the same order as the promises went in.' },
          { t: 'code', q: 'Get the prices of `tea`, `jam` and `milk` with `Promise.allSettled`. Add up the ones that worked, count the ones that failed, and print `Total: 7, failed: 1`.',
            starter: TS_PRICE + `
async function main() {
}
main();`,
            expect: 'Total: 7, failed: 1',
            must: [[/Promise\.allSettled/, 'Use `Promise.allSettled`, so one failure doesn’t lose the rest.'], [/status\s*===?\s*"(fulfilled|rejected)"/, 'Check each result’s `status` before using its `value`.']],
            nudge: 'Two counters, and one loop over the results.',
            hint: '`const results = await Promise.allSettled(["tea", "jam", "milk"].map(price));`, then `for (const r of results) { if (r.status === "fulfilled") total += r.value; else failed++; }`.',
            sol: TS_PRICE + `
async function main() {
  const results = await Promise.allSettled(
    ["tea", "jam", "milk"].map(price)
  );
  let total = 0;
  let failed = 0;
  for (const r of results) {
    if (r.status === "fulfilled") total += r.value;
    else failed++;
  }
  console.log("Total: " + total + ", failed: " + failed);
}
main();` }
        ]
      },
      {
        id: 'ts19l2', title: 'Time limits and second tries', blurb: 'Racing a timer, and trying again',
        steps: [
          { t: 'learn', h: 'A race',
            md: '`Promise.race` settles as soon as the first promise does. Race a slow job against a timer that fails, and you have a time limit.\n\nThe timer’s type is `Promise<never>`: it never gives a value, it only fails. So the race’s type is just the job’s, `string`.',
            code: TS_LIMIT + `
async function slow(): Promise<string> {
  await wait(300);
  return "done";
}

async function main() {
  try {
    console.log(await Promise.race([slow(), timeout(100)]));
  } catch (e) {
    console.log((e as Error).message);
  }
}
main();` },
          { t: 'learn', h: 'Try again',
            md: 'Some failures pass, such as a busy server. `retry` calls a function up to a number of times, and gives back the first success. It’s generic, so whatever comes back keeps its type.\n\nIt takes a function rather than a promise, because a promise has already started: trying again means making a new one.',
            code: `async function retry<T>(
  job: () => Promise<T>,
  times: number
): Promise<T> {
  let last: unknown;
  for (let i = 1; i <= times; i++) {
    try {
      return await job();
    } catch (e) {
      last = e;
      console.log("Try " + i + " failed");
    }
  }
  throw last;
}

let calls = 0;
async function flaky(): Promise<string> {
  calls++;
  if (calls < 3) throw new Error("busy");
  return "answered on try " + calls;
}

retry(flaky, 5).then(console.log);` },
          { t: 'choice', q: 'Why is the timer’s type `Promise<never>`?',
            opts: ['It only ever fails, so it never gives a value', 'It never finishes at all', 'It can hold a value of any type', '`never` makes it run before the job'], a: 0,
            why: '`never` is the type with no values. A promise of `never` can only reject, which is exactly what a time limit does.' },
          { t: 'choice', q: '`retry` takes `() => Promise<T>`, not a `Promise<T>`. Why?',
            opts: ['Each try needs a fresh start, and a promise has already started', 'Functions are quicker to pass than promises', 'TypeScript can’t type a promise as an argument', 'A promise can only be awaited inside a loop'], a: 0,
            why: 'A promise is a job already under way, and once it has failed, it stays failed. Calling the function again starts a new one.' },
          { t: 'code', q: 'Write `withLimit<T>(p: Promise<T>, ms: number): Promise<T>` with `Promise.race` and `timeout`. Then give `slow` 100 ms and print the message it fails with, and give `quick` 100 ms and print its answer.',
            starter: TS_LIMIT + `
async function slow(): Promise<string> {
  await wait(300);
  return "slow";
}

async function quick(): Promise<number> {
  await wait(10);
  return 42;
}

async function main() {
}
main();`,
            expect: 'Too slow\n42',
            must: [[/withLimit\b[^(]*<\s*T\s*,?\s*>\s*\(\s*\w+\s*:\s*Promise\s*<\s*T\s*>\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*Promise\s*<\s*T\s*>/, 'Type it `withLimit<T>(p: Promise<T>, ms: number): Promise<T>`.'], [/Promise\.race/, 'Race the promise against `timeout(ms)` with `Promise.race`.']],
            nudge: 'The body is one line. In `main`, the slow one goes inside `try`.',
            hint: '`return Promise.race([p, timeout(ms)]);`. In `main`: `try { await withLimit(slow(), 100); } catch (e) { console.log((e as Error).message); }`, then `console.log(await withLimit(quick(), 100));`.',
            sol: TS_LIMIT + `
function withLimit<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, timeout(ms)]);
}

async function slow(): Promise<string> {
  await wait(300);
  return "slow";
}

async function quick(): Promise<number> {
  await wait(10);
  return 42;
}

async function main() {
  try {
    await withLimit(slow(), 100);
  } catch (e) {
    console.log((e as Error).message);
  }
  console.log(await withLimit(quick(), 100));
}
main();` }
        ]
      },
      {
        id: 'ts19l3', title: 'Build: a careful fetcher', blurb: 'Three stages: retries, a time limit, then everyone at once', build: true,
        steps: [
          { t: 'learn', h: 'A server with bad days',
            md: '`getUser` stands in for a real server. User 1 answers. User 2 is busy the first two times. User 3 takes half a second. User 4 doesn’t exist.\n\nThis build makes a fetcher that copes with all of it. It has three stages, and your code carries over.',
            code: TS_USERS + `
getUser(1).then(u => console.log(u.name));` },
          { t: 'code', q: 'Stage 1. Write `retry<T>(job: () => Promise<T>, times: number): Promise<T>`, as in the last lesson, without the messages. In `main`, get user 2 with up to three tries, and print the name.',
            starter: TS_USERS + `
async function main() {
}
main();`,
            expect: 'Bo',
            must: [[/retry\s*<\s*T\s*>\s*\(\s*\w+\s*:\s*\(\s*\)\s*=>\s*Promise\s*<\s*T\s*>\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*Promise\s*<\s*T\s*>/, 'Type it `retry<T>(job: () => Promise<T>, times: number): Promise<T>`.'], [/retry\s*\(\s*\(\s*\)\s*=>\s*getUser\s*\(\s*2\s*\)\s*,\s*3\s*\)/, 'Call `retry(() => getUser(2), 3)`.']],
            nudge: 'Return the first `await job()` that works. Keep the last error, and throw it after the loop.',
            hint: '`let last: unknown; for (let i = 1; i <= times; i++) { try { return await job(); } catch (e) { last = e; } } throw last;`',
            sol: TS_CF1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `timeout` and `withLimit` from the last lesson. Then write `careful(id: number): Promise<User>`, which makes up to three tries, each limited to 100 ms. Print user 1’s name, fetched with `careful`.',
            starter: TS_CF1,
            expect: 'Bo\nAnn',
            must: [[/function\s+careful\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*Promise\s*<\s*User\s*>/, 'Type it `careful(id: number): Promise<User>`.'], [/retry\s*\(\s*\(\s*\)\s*=>\s*withLimit\s*\(/, 'Each try is a `withLimit`: `retry(() => withLimit(getUser(id), 100), 3)`.']],
            nudge: 'The limit goes inside the job that `retry` calls, so each try gets its own 100 ms.',
            hint: '`function careful(id: number): Promise<User> { return retry(() => withLimit(getUser(id), 100), 3); }`, then `console.log((await careful(1)).name);` in `main`.',
            sol: TS_CF2 },
          { t: 'code', carry: true, q: 'Stage 3. Fetch users 1 to 4 with `careful`, all at once, with `Promise.allSettled`. For each, print the name, or `failed: ` and the error’s message.',
            starter: TS_CF2,
            expect: 'Bo\nAnn\nAnn\nBo\nfailed: Too slow\nfailed: no such user',
            must: [[/Promise\.allSettled/, 'Use `Promise.allSettled`, so the two failures don’t lose the other two.'], [/map\s*\(\s*careful\s*\)|careful\s*\(\s*\w+\s*\)/, 'Fetch each one with `careful`.']],
            nudge: 'Check `status` for each result. A rejected one’s `reason` is `unknown`, so say it’s an `Error` before reading its message.',
            hint: '`const results = await Promise.allSettled([1, 2, 3, 4].map(careful));`, then for each: `if (r.status === "fulfilled") console.log(r.value.name); else console.log("failed: " + (r.reason as Error).message);`.',
            sol: TS_CF3,
            why: 'Busy is tried again, slow is cut off, missing is reported, and none of them stops the others. That’s what a fetcher in a real app has to cope with, every day.' }
        ]
      }
    ]
  },
  {
    id: 'ts20', title: 'Code that lasts',
    lessons: [
      {
        id: 'ts20l1', title: 'Tests', blurb: 'Checks that run, and checks that a type is refused',
        steps: [
          { t: 'learn', h: 'Code that checks code',
            md: 'A test runs a function with an input whose answer you know, and says whether it got it. A handful of tests means you can change code later without fear: if they still pass, nothing you rely on broke.',
            code: `function check<T>(name: string, got: T, want: T) {
  console.log((got === want ? "pass " : "FAIL ") + name);
}

function vat(pence: number): number {
  return Math.round(pence * 0.2);
}

check("vat on 100", vat(100), 20);
check("vat rounds", vat(99), 20);
check("vat on 0", vat(0), 0);` },
          { t: 'learn', h: 'The types check the test', oops: true,
            md: '`got` and `want` share one type, `T`, so a test that compares a number with a string doesn’t compile. The test itself had a bug, and it’s caught before it can pass by accident or fail for the wrong reason.',
            code: `function check<T>(name: string, got: T, want: T) {
  console.log((got === want ? "pass " : "FAIL ") + name);
}

function vat(pence: number): number {
  return Math.round(pence * 0.2);
}

check("vat on 100", vat(100), "20");` },
          { t: 'learn', h: 'Testing that something is refused',
            md: 'Types are part of what a function promises: `vat` must refuse text. `// @ts-expect-error` on the line above says “the next line should be a type error”. If it is, all is well. If one day it isn’t, the comment itself becomes the error.\n\nType tests are checked, never run, so they go in a function that’s never called.',
            code: `function vat(pence: number): number {
  return Math.round(pence * 0.2);
}

function typeTests() {
  // @ts-expect-error: text is not a price
  vat("100");
}

console.log("Type tests checked");` },
          { t: 'learn', h: 'When it isn’t refused', oops: true,
            md: 'Here `vat` was changed to take anything. Now the line is fine, and the type test catches the change, as an unused `@ts-expect-error`.',
            code: `function vat(pence: any): number {
  return Math.round(pence * 0.2);
}

function typeTests() {
  // @ts-expect-error: text is not a price
  vat("100");
}

console.log("Type tests checked");` },
          { t: 'choice', q: 'What does `// @ts-expect-error` do?',
            opts: ['Insists the next line is a type error', 'Hides every type error in the whole file', 'Turns the next line into a comment', 'Runs the next line only while testing'], a: 0,
            why: 'It’s a test for the types: it passes while the line is refused, and fails as soon as it isn’t.' },
          { t: 'code', q: 'Write three tests for `initials` with `check`: `"Ann Lee"` gives `"AL"`, `"Bo"` gives `"B"`, and `"  cy  do "` gives `"CD"`. Then add a type test, in `typeTests`, that `initials(42)` is refused.',
            starter: `function check<T>(name: string, got: T, want: T) {
  console.log((got === want ? "pass " : "FAIL ") + name);
}

function initials(name: string): string {
  return name.trim().split(/\\s+/)
    .map(w => w[0].toUpperCase()).join("");
}

function typeTests() {
}`,
            expectRe: /^(pass [^\n]+\n){2}pass [^\n]+$/, goal: 'pass Ann Lee\npass one name\npass extra spaces', goalNote: 'It should print three passes, such as',
            must: [[/check\s*\([^)]*initials\s*\(\s*"Ann Lee"\s*\)\s*,\s*"AL"\s*\)/, 'Test `initials("Ann Lee")` against `"AL"`.'], [/check\s*\([^)]*initials\s*\(\s*"Bo"\s*\)\s*,\s*"B"\s*\)/, 'Test `initials("Bo")` against `"B"`.'], [/check\s*\([^)]*initials\s*\(\s*"\s+cy\s+do\s*"\s*\)\s*,\s*"CD"\s*\)/, 'Test `initials("  cy  do ")` against `"CD"`.'], [/function\s+typeTests[^{]*\{[^}]*initials\s*\(\s*42\s*\)/, 'Inside `typeTests`, add `initials(42);`, with `// @ts-expect-error` on the line above it.']],
            nudge: 'Each test is one `check` with a name, the call, and the answer you expect.',
            hint: '`check("Ann Lee", initials("Ann Lee"), "AL");`, and two more like it. In `typeTests`: `// @ts-expect-error: a number is not a name`, then `initials(42);`.',
            sol: `function check<T>(name: string, got: T, want: T) {
  console.log((got === want ? "pass " : "FAIL ") + name);
}

function initials(name: string): string {
  return name.trim().split(/\\s+/)
    .map(w => w[0].toUpperCase()).join("");
}

check("Ann Lee", initials("Ann Lee"), "AL");
check("one name", initials("Bo"), "B");
check("extra spaces", initials("  cy  do "), "CD");

function typeTests() {
  // @ts-expect-error: a number is not a name
  initials(42);
}` }
        ]
      },
      {
        id: 'ts20l2', title: 'Changing code safely', blurb: 'Let the compiler find everything a change touches',
        steps: [
          { t: 'learn', h: 'Change the type first', oops: true,
            md: 'Renaming a field by hand means finding every use of it, and missing one. With types, change the type first. Every place that used the old name becomes an error, with its line number, and when there are none left, the change is complete.\n\nHere `name` has just become `fullName` in the type, and the compiler lists what’s left to do.',
            code: `type User = { fullName: string; age: number };

const ann: User = { name: "Ann Lee", age: 31 };

function label(u: User): string {
  return u.name + " (" + u.age + ")";
}
console.log(label(ann));` },
          { t: 'learn', h: 'A new case',
            md: 'Adding a member to a union works the same way, when every `switch` ends with a check that nothing was left out. `assertNever` takes a `never`, so it only compiles when every case above it has been handled. You met this check in Level 2.',
            code: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "square"; side: number };

function assertNever(x: never): never {
  throw new Error("Unexpected: " + JSON.stringify(x));
}

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return 3.14 * s.r * s.r;
    case "square": return s.side * s.side;
    default: return assertNever(s);
  }
}
console.log(area({ kind: "square", side: 3 }));` },
          { t: 'learn', h: 'Add a triangle', oops: true,
            md: 'Add a triangle to `Shape`, and `assertNever` now gets something that isn’t `never`. The error points straight at the `switch` that needs a new case, and every other `switch` like it.',
            code: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "square"; side: number }
  | { kind: "triangle"; base: number; h: number };

function assertNever(x: never): never {
  throw new Error("Unexpected: " + JSON.stringify(x));
}

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return 3.14 * s.r * s.r;
    case "square": return s.side * s.side;
    default: return assertNever(s);
  }
}
console.log(area({ kind: "square", side: 3 }));` },
          { t: 'choice', q: 'You rename `name` to `fullName` in a type. What’s the quickest safe way to find every place that needs changing?',
            opts: ['Let the compiler check: every old use is now an error', 'Search all the files for the word name', 'Run the program and see what breaks', 'Read every file from top to bottom'], a: 0,
            why: 'A search finds every other `name` too, and misses nothing only by luck. The compiler finds exactly the uses of that field, and no others.' },
          { t: 'fix', q: 'The shop’s items now say `pricePence` instead of `price`, and the code no longer compiles. Follow the errors, and fix every use, so that it prints the basket’s total again.',
            starter: `type Item = { name: string; pricePence: number };

const basket: Item[] = [
  { name: "Tea", price: 250 },
  { name: "Jam", price: 199 }
];

function total(items: Item[]): number {
  let sum = 0;
  for (const i of items) sum += i.price;
  return sum;
}

console.log("£" + (total(basket) / 100).toFixed(2));`,
            expect: '£4.49',
            must: [[/pricePence\s*:\s*250/, 'Rename Tea’s `price:` to `pricePence:`.'], [/pricePence\s*:\s*199/, 'Rename Jam’s `price:` to `pricePence:`.'], [/\.pricePence\b/, 'Read `i.pricePence` in `total`.']],
            mustNot: [[/\bprice\s*:/, 'Rename `price:` to `pricePence:` in both items.'], [/\.price\b/, 'Read `i.pricePence` in `total`.']],
            nudge: 'There are three errors: two in the list of items, and one in `total`.',
            hint: '`{ name: "Tea", pricePence: 250 }`, the same for Jam, and `sum += i.pricePence;`.',
            sol: `type Item = { name: string; pricePence: number };

const basket: Item[] = [
  { name: "Tea", pricePence: 250 },
  { name: "Jam", pricePence: 199 }
];

function total(items: Item[]): number {
  let sum = 0;
  for (const i of items) sum += i.pricePence;
  return sum;
}

console.log("£" + (total(basket) / 100).toFixed(2));` },
          { t: 'code', q: 'Add a triangle, `{ kind: "triangle"; base: number; h: number }`, to `Shape`, and its case to `area`: half the base times the height. Keep `assertNever` at the end. Print the area of a triangle with base 4 and height 3.',
            starter: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "square"; side: number };

function assertNever(x: never): never {
  throw new Error("Unexpected: " + JSON.stringify(x));
}

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return 3.14 * s.r * s.r;
    case "square": return s.side * s.side;
    default: return assertNever(s);
  }
}`,
            expect: '6',
            must: [[/kind\s*:\s*"triangle"\s*;\s*base\s*:\s*number\s*;\s*h\s*:\s*number/, 'Add `| { kind: "triangle"; base: number; h: number }` to `Shape`.'], [/case\s+"triangle"/, 'Give `area` a `case "triangle"`.'], [/assertNever\s*\(\s*s\s*\)/, 'Keep `default: return assertNever(s);` at the end.']],
            nudge: 'Change the type first, and the error shows you where the new case goes.',
            hint: '`case "triangle": return s.base * s.h / 2;`, then `console.log(area({ kind: "triangle", base: 4, h: 3 }));`.',
            sol: `type Shape =
  | { kind: "circle"; r: number }
  | { kind: "square"; side: number }
  | { kind: "triangle"; base: number; h: number };

function assertNever(x: never): never {
  throw new Error("Unexpected: " + JSON.stringify(x));
}

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return 3.14 * s.r * s.r;
    case "square": return s.side * s.side;
    case "triangle": return s.base * s.h / 2;
    default: return assertNever(s);
  }
}
console.log(area({ kind: "triangle", base: 4, h: 3 }));` }
        ]
      },
      {
        id: 'ts20l3', title: 'Build: a validator that knows its types', blurb: 'Three stages: checks, an object of checks, and a type for free', build: true,
        steps: [
          { t: 'learn', h: 'Write it once',
            md: 'Data from outside arrives as `unknown`. You check it when the program runs, and you write a type for TypeScript, and the two can drift apart. This build writes the checks once and lets TypeScript work out the type from them, which is how validation libraries such as Zod work.\n\nThree stages, and your code carries over.' },
          { t: 'code', q: 'Stage 1. A `Check<T>` is a function that takes `unknown` and returns a `T`, or throws. Write the type, then `text: Check<string>` and `num: Check<number>`, which throw an `Error` with the message `Expected text` or `Expected a number`. Print `text("Ann")`, then try `num("7")` and print its message.',
            starter: '',
            expect: 'Ann\nExpected a number',
            must: [[/type\s+Check\s*<\s*T\s*>\s*=\s*\(\s*\w+\s*:\s*unknown\s*\)\s*=>\s*T/, 'Start with `type Check<T> = (value: unknown) => T;`.'], [/text\s*:\s*Check\s*<\s*string\s*>/, 'Type `text` as `Check<string>`.'], [/num\s*:\s*Check\s*<\s*number\s*>/, 'Type `num` as `Check<number>`.'], [/typeof\s+\w+\s*!==?\s*"number"/, 'Check with `typeof v !== "number"`.']],
            nudge: 'After the `typeof` check, TypeScript knows the type, so the value can be returned as it is.',
            hint: '`const num: Check<number> = v => { if (typeof v !== "number") throw new Error("Expected a number"); return v; };`, and the same for `text`.',
            sol: TS_VAL1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `object`, which takes a check for each field and gives back a check for the whole object. Type it `object<S extends Record<string, Check<unknown>>>(shape: S): Check<{ [K in keyof S]: ReturnType<S[K]> }>`. Make `person`, with `name: text` and `age: num`, check `{"name":"Bo","age":41}`, and print the age plus one.',
            starter: TS_VAL1,
            expect: 'Ann\nExpected a number\n42',
            must: [[/function\s+object\s*<\s*S\s+extends\s+Record\s*<\s*string\s*,\s*Check\s*<\s*unknown\s*>\s*>\s*>/, 'Start with `function object<S extends Record<string, Check<unknown>>>(`.'], [/Check\s*<\s*\{\s*\[\s*K\s+in\s+keyof\s+S\s*\]\s*:\s*ReturnType\s*<\s*S\s*\[\s*K\s*\]\s*>\s*\}\s*>/, 'It returns `Check<{ [K in keyof S]: ReturnType<S[K]> }>`.'], [/object\s*\(\s*\{\s*name\s*:\s*text\s*,\s*age\s*:\s*num\s*\}\s*\)/, 'Make `person` with `object({ name: text, age: num })`.']],
            nudge: 'Inside, check that the value is an object, then run each field’s check on that field, and collect the answers.',
            hint: 'Return `v => { … }`: throw `Expected an object` unless `typeof v === "object" && v !== null`; then `for (const k in shape) out[k] = shape[k]((v as Record<string, unknown>)[k]);` and `return out as { [K in keyof S]: ReturnType<S[K]> };`.',
            sol: TS_VAL2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `Infer<C>`, the type a check makes: `C extends Check<infer T> ? T : never`. Name `Person` with it from `person`, without writing the type out, and write `greet(p: Person): string`. Print the greeting for Bo, then check `{"name":"Cy"}` and print its error.',
            starter: TS_VAL2,
            expect: 'Ann\nExpected a number\n42\nHello, Bo, 41\nExpected a number',
            must: [[/type\s+Infer\s*<\s*C\s*>\s*=\s*C\s+extends\s+Check\s*<\s*infer\s+(\w+)\s*>\s*\?\s*\1\s*:\s*never/, 'Write `type Infer<C> = C extends Check<infer T> ? T : never;`.'], [/type\s+Person\s*=\s*Infer\s*<\s*typeof\s+person\s*>/, 'Name it `type Person = Infer<typeof person>;`.'], [/function\s+greet\s*\(\s*\w+\s*:\s*Person\s*\)\s*:\s*string/, 'Type it `greet(p: Person): string`.']],
            nudge: '`typeof person` is the check’s type. `Infer` pulls out what it makes.',
            hint: '`type Person = Infer<typeof person>;`, then `return "Hello, " + p.name + ", " + p.age;`. For Cy, `person(JSON.parse(\'{"name":"Cy"}\'))` inside `try`.',
            sol: TS_VAL3,
            why: 'That completes Level 5, and the TypeScript course. One list of checks tests the data while the program runs, and gives TypeScript its type, so the two can never drift apart. Add `email` to `person` with a check of your own, and watch `Person` gain it for free.' }
        ]
      }
    ]
  }
);
