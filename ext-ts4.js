/* TypeScript, Level 4 (units ts13 to ts16): types that compute, collections and data that doesn't change, errors you can trust,
   and code fit for a library. The same rules as Levels 1 to 3: \` and \${ for TypeScript's own backticks inside these strings. */
var TS_RED1 = `type State = { count: number; log: string[] };

type Action =
  | { type: "add"; by: number }
  | { type: "reset" };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "add":
      return { ...s, count: s.count + a.by };
    case "reset":
      return { ...s, count: 0 };
  }
}

const start: State = { count: 0, log: [] };
const next = reducer(start, { type: "add", by: 5 });
console.log(next.count, start.count);
`;
var TS_RED2 = `type State = { count: number; log: string[] };

type Action =
  | { type: "add"; by: number }
  | { type: "reset" }
  | { type: "note"; text: string };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "add":
      return { ...s, count: s.count + a.by };
    case "reset":
      return { ...s, count: 0 };
    case "note":
      return { ...s, log: [...s.log, a.text] };
    default: {
      const missed: never = a;
      return missed;
    }
  }
}

const start: State = { count: 0, log: [] };
const next = reducer(start, { type: "add", by: 5 });
console.log(next.count, start.count);
const noted = reducer(next, { type: "note", text: "five" });
console.log(noted.log, next.log);
`;
var TS_RED3 = TS_RED2 + `
const actions: readonly Action[] = [
  { type: "add", by: 2 },
  { type: "note", text: "two" },
  { type: "add", by: 3 },
  { type: "reset" },
  { type: "add", by: 4 },
];

function replay(list: readonly Action[]): State {
  return list.reduce(reducer, start);
}

const end = replay(actions);
console.log(end.count, end.log);
console.log(replay(actions.slice(0, 3)).count);
`;
var TS_VAL1 = `type Rule = (value: string) => string | null;

const required: Rule = v =>
  v.trim() === "" ? "is required" : null;

function check(value: string, rules: Rule[]): string[] {
  const errors: string[] = [];
  for (const rule of rules) {
    const problem = rule(value);
    if (problem !== null) errors.push(problem);
  }
  return errors;
}

console.log(check("", [required]), check("Ann", [required]));
`;
var TS_VAL2 = TS_VAL1 + `
function minLength(n: number): Rule {
  return v => v.length < n ? \`needs \${n} or more letters\` : null;
}

const noSpaces: Rule = v =>
  v.includes(" ") ? "has a space" : null;

console.log(check("a b", [required, minLength(4), noSpaces]));
`;
var TS_VAL3 = TS_VAL2 + `
type Form = { name: string; user: string };
type Errors<T> = { [K in keyof T]?: string[] };

const rules: { [K in keyof Form]: Rule[] } = {
  name: [required],
  user: [required, minLength(3), noSpaces],
};

function validate(form: Form): Errors<Form> {
  const out: Errors<Form> = {};
  for (const key of Object.keys(rules) as (keyof Form)[]) {
    const errs = check(form[key], rules[key]);
    if (errs.length > 0) out[key] = errs;
  }
  return out;
}

console.log(validate({ name: "Ann", user: "a b" }));
console.log(validate({ name: "Bo", user: "bo99" }));
`;
var TS_EMIT1 = `type Events = {
  join: string;
  score: number;
};

type Handler<T> = (payload: T) => void;

class Emitter<E extends Record<string, unknown>> {
  private handlers: { [K in keyof E]?: Handler<E[K]>[] } = {};

  on<K extends keyof E>(name: K, h: Handler<E[K]>): void {
    const list = this.handlers[name] ?? [];
    list.push(h);
    this.handlers[name] = list;
  }

  emit<K extends keyof E>(name: K, payload: E[K]): void {
    for (const h of this.handlers[name] ?? []) h(payload);
  }
}

const game = new Emitter<Events>();
game.on("join", who => console.log("Hello, " + who));
game.on("score", n => console.log("Score: " + n));
game.emit("join", "Ann");
game.emit("score", 10);
`;
var TS_EMIT2 = `type Events = {
  join: string;
  score: number;
};

type Handler<T> = (payload: T) => void;

class Emitter<E extends Record<string, unknown>> {
  private handlers: { [K in keyof E]?: Handler<E[K]>[] } = {};

  on<K extends keyof E>(name: K, h: Handler<E[K]>): () => void {
    const list = this.handlers[name] ?? [];
    list.push(h);
    this.handlers[name] = list;
    return () => {
      this.handlers[name] = (this.handlers[name] ?? [])
        .filter(x => x !== h);
    };
  }

  emit<K extends keyof E>(name: K, payload: E[K]): void {
    for (const h of this.handlers[name] ?? []) h(payload);
  }
}

const game = new Emitter<Events>();
game.on("join", who => console.log("Hello, " + who));
const stop = game.on("score", n => console.log("Score: " + n));
game.on("score", n => console.log("Logged " + n));
game.emit("join", "Ann");
game.emit("score", 10);
stop();
game.emit("score", 20);
`;
var TS_EMIT3 = TS_EMIT2.replace(`  emit<K extends keyof E>`, `  once<K extends keyof E>(name: K, h: Handler<E[K]>): void {
    const stop = this.on(name, payload => {
      stop();
      h(payload);
    });
  }

  emit<K extends keyof E>`) + `
game.once("join", who => console.log("First in: " + who));
game.emit("join", "Bo");
game.emit("join", "Cy");
`;

COURSE_TS.units.push(
  {
    id: 'ts13', title: 'Types that compute',
    lessons: [
      {
        id: 'ts13l1', title: 'Mapped types', blurb: 'A new type made from every key of another',
        steps: [
          { t: 'learn', h: 'For each key',
            md: 'A mapped type goes through every key of a type and makes a new property for each. `[K in keyof T]` means “for each key `K` of `T`”, and `T[K]` is that key’s type.\n\n`Partial`, `Readonly` and `Record` are written this way. Here’s `Partial`, made by hand.',
            code: `type MyPartial<T> = { [K in keyof T]?: T[K] };

type User = { name: string; age: number };
const change: MyPartial<User> = { age: 32 };
console.log(change);` },
          { t: 'learn', h: 'A different type for each',
            md: 'The new properties don’t have to keep their types. Here every key of a form gets a `boolean`, saying whether that field has been touched.',
            code: `type Flags<T> = { [K in keyof T]: boolean };

type Form = { name: string; email: string };
const touched: Flags<Form> = { name: true, email: false };
console.log(touched.name, touched.email);` },
          { t: 'learn', h: 'Adding and removing marks', oops: true,
            md: '`readonly` and `?` can be added in front of a key, and taken away with a minus: `-?` makes every key required, as the built-in `Required` does. A missing key is then refused.',
            code: `type MyRequired<T> = { [K in keyof T]-?: T[K] };

type Settings = { theme?: string; size?: number };
const full: MyRequired<Settings> = { theme: "dark" };` },
          { t: 'choice', q: 'With `type Flags<T> = { [K in keyof T]: boolean }`, what is `Flags<{ a: string; b: number }>`?',
            opts: ['`{ a: boolean; b: boolean }`', '`{ a: string; b: number }`', '`boolean[]`', '`{ boolean: boolean }`'], a: 0,
            why: 'Each key of the original is kept, and each gets the type after the colon: `boolean`.' },
          { t: 'code', q: 'Write the mapped type `Nullable<T>`, which allows every property of `T` to be `null` as well. Use it for `draft`.',
            starter: `type User = { name: string; age: number };

const draft = { name: "Ann", age: null };
console.log(draft);`,
            expect: "{name: 'Ann', age: null}",
            must: [[/type\s+Nullable\s*<\s*T\s*>\s*=\s*\{\s*\[\s*K\s+in\s+keyof\s+T\s*\]\s*:\s*(T\s*\[\s*K\s*\]\s*\|\s*null|null\s*\|\s*T\s*\[\s*K\s*\])\s*;?\s*\}/, 'Write `type Nullable<T> = { [K in keyof T]: T[K] | null };`.'], [/draft\s*:\s*Nullable\s*<\s*User\s*>/, 'Give `draft` the type `Nullable<User>`.']],
            nudge: 'For each key, the original type, or `null`.',
            hint: '`type Nullable<T> = { [K in keyof T]: T[K] | null };`, then `const draft: Nullable<User> = …`.',
            sol: `type User = { name: string; age: number };
type Nullable<T> = { [K in keyof T]: T[K] | null };

const draft: Nullable<User> = { name: "Ann", age: null };
console.log(draft);` },
          { t: 'code', q: 'Write `Counts<T>`, a mapped type with a `number` for every key of `T`, and use it to count how many letters each field of `form` has.',
            starter: `type Form = { name: string; town: string };
const form: Form = { name: "Ann", town: "Ripon" };

const counts = {
  name: form.name.length,
  town: form.town.length,
};
console.log(counts.name, counts.town);`,
            expect: '3 5',
            must: [[/type\s+Counts\s*<\s*T\s*>\s*=\s*\{\s*\[\s*K\s+in\s+keyof\s+T\s*\]\s*:\s*number\s*;?\s*\}/, 'Write `type Counts<T> = { [K in keyof T]: number };`.'], [/counts\s*:\s*Counts\s*<\s*Form\s*>/, 'Give `counts` the type `Counts<Form>`.']],
            nudge: 'The same shape as `Flags`, with `number` in place of `boolean`.',
            hint: '`type Counts<T> = { [K in keyof T]: number };`, then `const counts: Counts<Form> = { … }`.',
            sol: `type Form = { name: string; town: string };
type Counts<T> = { [K in keyof T]: number };
const form: Form = { name: "Ann", town: "Ripon" };

const counts: Counts<Form> = {
  name: form.name.length,
  town: form.town.length,
};
console.log(counts.name, counts.town);` }
        ]
      },
      {
        id: 'ts13l2', title: 'Conditional types', blurb: 'Types that choose, and infer to pull a type out of another',
        steps: [
          { t: 'learn', h: 'A type that chooses',
            md: '`A extends B ? X : Y` reads like a question: if `A` fits `B`, the type is `X`, otherwise `Y`. It’s worked out while TypeScript checks, not when the code runs.',
            code: `type IsText<T> = T extends string ? "text" : "other";

const a: IsText<"hello"> = "text";
const b: IsText<42> = "other";
console.log(a, b);` },
          { t: 'learn', h: 'Across a union',
            md: 'Given a union, a conditional type answers for each member separately, and joins the answers. That makes it a filter: answering `never` drops a member. The built-in `Exclude` and `Extract` work this way.',
            code: `type Shape = "circle" | "square" | "line";
type Flat = Exclude<Shape, "circle" | "square">;
type NoLine<T> = T extends "line" ? never : T;

const f: Flat = "line";
const s: NoLine<Shape> = "square";
console.log(f, s);` },
          { t: 'learn', h: 'infer',
            md: '`infer` names a part of a type, so it can be used in the answer. `T extends (infer E)[] ? E : never` asks “is `T` a list of something?”, and if so, gives back that something. `ReturnType` is built the same way.',
            code: `type ItemOf<T> = T extends (infer E)[] ? E : never;
type ResultOf<F> = F extends (...args: any[]) => infer R ? R : never;

const n: ItemOf<number[]> = 7;
const s: ResultOf<() => string> = "done";
console.log(n, s);` },
          { t: 'learn', h: 'Wrong for the answer', oops: true,
            md: 'The answer is a real type, so a value that doesn’t fit it is refused, just as with any other.',
            code: `type ItemOf<T> = T extends (infer E)[] ? E : never;

const n: ItemOf<string[]> = 7;
console.log(n);` },
          { t: 'choice', q: 'What is `Exclude<"a" | "b" | "c", "b">`?',
            opts: ['`"a" | "c"`', '`"b"`', '`"a" | "b" | "c"`', '`never`'], a: 0,
            why: 'Each member is asked whether it fits `"b"`. `"b"` does, and is dropped; the others stay.' },
          { t: 'code', q: 'Write `Unwrap<T>`: if `T` is a `Promise` of something, it’s that something, and otherwise it’s `T` itself. Use `infer`.',
            starter: `const a: Unwrap<Promise<number>> = 5;
const b: Unwrap<string> = "plain";
console.log(a, b);`,
            expect: '5 plain',
            must: [[/type\s+Unwrap\s*<\s*T\s*>\s*=\s*T\s+extends\s+Promise\s*<\s*infer\s+(\w+)\s*>\s*\?\s*\1\s*:\s*T/, 'Write `type Unwrap<T> = T extends Promise<infer V> ? V : T;`.']],
            nudge: '`Promise<infer V>` names what’s inside the promise.',
            hint: '`type Unwrap<T> = T extends Promise<infer V> ? V : T;`',
            sol: `type Unwrap<T> = T extends Promise<infer V> ? V : T;

const a: Unwrap<Promise<number>> = 5;
const b: Unwrap<string> = "plain";
console.log(a, b);` },
          { t: 'code', q: 'Write `OnlyText<T>`, which keeps the members of a union that are strings, and drops the rest. Use it for `label`.',
            starter: `type Mixed = "yes" | "no" | 0 | 1 | true;

const label = "yes";
console.log(label);`,
            expect: 'yes',
            must: [[/type\s+OnlyText\s*<\s*T\s*>\s*=\s*T\s+extends\s+string\s*\?\s*T\s*:\s*never/, 'Write `type OnlyText<T> = T extends string ? T : never;`.'], [/label\s*:\s*OnlyText\s*<\s*Mixed\s*>/, 'Give `label` the type `OnlyText<Mixed>`.']],
            nudge: 'Keep `T` when it fits `string`, and answer `never` when it doesn’t.',
            hint: '`type OnlyText<T> = T extends string ? T : never;`, then `const label: OnlyText<Mixed> = "yes";`.',
            sol: `type Mixed = "yes" | "no" | 0 | 1 | true;
type OnlyText<T> = T extends string ? T : never;

const label: OnlyText<Mixed> = "yes";
console.log(label);` }
        ]
      },
      {
        id: 'ts13l3', title: 'Template literal types', blurb: 'Types made of text, and keys renamed as they’re mapped',
        steps: [
          { t: 'learn', h: 'Text, as a type',
            md: 'A template literal type is built like a template string, from other types. With a union inside, it makes every combination.',
            code: `type Size = "S" | "M";
type Colour = "red" | "blue";
type Sku = \`\${Size}-\${Colour}\`;

const item: Sku = "M-blue";
console.log(item);` },
          { t: 'learn', h: 'Every combination is checked', oops: true,
            md: 'Only the combinations it makes are allowed, so a typing mistake in a key or name is caught.',
            code: `type Size = "S" | "M";
type Colour = "red" | "blue";
type Sku = \`\${Size}-\${Colour}\`;

const item: Sku = "M-bleu";
console.log(item);` },
          { t: 'learn', h: 'Renaming keys',
            md: 'In a mapped type, `as` renames each key as it goes. `Capitalize` gives a capital first letter, so `name` becomes `getName`. `string & K` keeps only the keys that are strings.',
            code: `type Getters<T> = {
  [K in keyof T as \`get\${Capitalize<string & K>}\`]: () => T[K];
};

type User = { name: string; age: number };
const g: Getters<User> = {
  getName: () => "Ann",
  getAge: () => 31,
};
console.log(g.getName(), g.getAge());` },
          { t: 'choice', q: 'How many strings fit `` `${"a" | "b"}${"1" | "2" | "3"}` ``?',
            opts: ['6', '5', '2', '3'], a: 0,
            why: 'Every combination: 2 first parts times 3 second parts makes 6.' },
          { t: 'code', q: 'Make a type `Handlers` with a function for each event in `Ev`, named `onClick`, `onHover` and so on. Each takes no values and returns nothing.',
            starter: `type Ev = "click" | "hover";

const h = {
  onClick: () => console.log("clicked"),
  onHover: () => console.log("hovered"),
};
h.onClick();
h.onHover();`,
            expect: 'clicked\nhovered',
            must: [[/type\s+Handlers\s*=\s*\{\s*\[\s*\w+\s+in\s+Ev\s+as\s+`on\$\{\s*Capitalize\s*<\s*\w+\s*>\s*\}`\s*\]\s*:\s*\(\s*\)\s*=>\s*void\s*;?\s*\}/, 'Write ``type Handlers = { [E in Ev as `on${Capitalize<E>}`]: () => void };``.'], [/h\s*:\s*Handlers/, 'Give `h` the type `Handlers`.']],
            nudge: 'Map over the union `Ev` itself, with `[E in Ev as …]`.',
            hint: '``type Handlers = { [E in Ev as `on${Capitalize<E>}`]: () => void };``',
            sol: `type Ev = "click" | "hover";
type Handlers = { [E in Ev as \`on\${Capitalize<E>}\`]: () => void };

const h: Handlers = {
  onClick: () => console.log("clicked"),
  onHover: () => console.log("hovered"),
};
h.onClick();
h.onHover();` },
          { t: 'code', q: 'Make a type `Route`, which only allows `/users/` followed by any text, or `/shop/` followed by any text. Use it for `go`’s parameter.',
            starter: `function go(path) {
  console.log("Going to " + path);
}

go("/users/42");
go("/shop/hats");`,
            expect: 'Going to /users/42\nGoing to /shop/hats',
            must: [[/type\s+Route\s*=\s*`\/(users|shop)\/\$\{\s*string\s*\}`\s*\|\s*`\/(users|shop)\/\$\{\s*string\s*\}`|type\s+Route\s*=\s*`\/\$\{\s*"(users|shop)"\s*\|\s*"(users|shop)"\s*\}\/\$\{\s*string\s*\}`/, 'Write ``type Route = `/users/${string}` | `/shop/${string}`;``.'], [/go\s*\(\s*\w+\s*:\s*Route\s*\)/, 'Type the parameter: `function go(path: Route)`.']],
            nudge: '`${string}` inside a template type stands for any text at all.',
            hint: '``type Route = `/users/${string}` | `/shop/${string}`;``',
            sol: `type Route = \`/users/\${string}\` | \`/shop/\${string}\`;

function go(path: Route) {
  console.log("Going to " + path);
}

go("/users/42");
go("/shop/hats");` }
        ]
      }
    ]
  },
  {
    id: 'ts14', title: 'Collections and data that stays put',
    lessons: [
      {
        id: 'ts14l1', title: 'Map and Set', blurb: 'Lookups with any kind of key, and lists without repeats',
        steps: [
          { t: 'learn', h: 'Map',
            md: 'A `Map` keeps pairs of a key and a value, and its type names both: `Map<string, number>`. Unlike a plain object, its keys can be of any type, it always keeps them in the order they went in, and `size` says how many there are.',
            code: `const stock = new Map<string, number>();
stock.set("tea", 4);
stock.set("jam", 0);
console.log(stock.get("tea"), stock.size, stock.has("cake"));
console.log(stock);` },
          { t: 'learn', h: 'get might miss',
            md: '`get` gives `undefined` for a key that isn’t there, so its type is the value or `undefined`. Use `??` or check first, as with any value that might be missing.',
            code: `const stock = new Map<string, number>([["tea", 4]]);
const cakes = stock.get("cake") ?? 0;
for (const [item, n] of stock) console.log(item, n);
console.log(cakes);` },
          { t: 'learn', h: 'Set',
            md: 'A `Set` holds each value once. Adding one that’s already there changes nothing. It’s the quick way to remove repeats, or to ask “have I seen this?”.',
            code: `const seen = new Set<string>();
for (const w of ["to", "be", "or", "not", "to", "be"]) seen.add(w);
console.log(seen.size, seen.has("or"));
console.log([...seen]);` },
          { t: 'choice', q: 'What type does `stock.get("tea")` have, for a `Map<string, number>`?',
            opts: ['`number | undefined`', '`number`', '`string`', '`[string, number]`'], a: 0,
            why: 'The key might not be in the map, so TypeScript adds `undefined`.' },
          { t: 'code', q: 'Count how often each word appears, in a `Map<string, number>`. Then print each word and its count, in the order the words first appeared.',
            starter: `const words = "red blue red green blue red".split(" ");
`,
            expect: 'red 3\nblue 2\ngreen 1',
            must: [[/new\s+Map\s*<\s*string\s*,\s*number\s*>/, 'Make the map with `new Map<string, number>()`.'], [/\.set\s*\(/, 'Update counts with `.set`.']],
            nudge: '`(counts.get(w) ?? 0) + 1` is the new count.',
            hint: '`const counts = new Map<string, number>(); for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);`, then `for (const [w, n] of counts) console.log(w, n);`.',
            sol: `const words = "red blue red green blue red".split(" ");
const counts = new Map<string, number>();
for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
for (const [w, n] of counts) console.log(w, n);` },
          { t: 'code', q: 'Write `firstRepeat`, which returns the first word that appears a second time, or `undefined` if none does. Use a `Set` of the words seen so far.',
            starter: `function firstRepeat() {
}

console.log(firstRepeat(["a", "b", "c", "b", "a"]));
console.log(firstRepeat(["x", "y"]));`,
            expect: 'b\nundefined',
            must: [[/new\s+Set\s*<\s*string\s*>/, 'Use `new Set<string>()`.'], [/firstRepeat\s*\(\s*\w+\s*:\s*(string\[\]|readonly\s+string\[\]|Array<string>)\s*\)\s*:\s*(string\s*\|\s*undefined|undefined\s*\|\s*string)/, 'Type it: `function firstRepeat(words: string[]): string | undefined`.']],
            nudge: 'For each word: if the set has it, that’s the answer. Otherwise add it.',
            hint: '`const seen = new Set<string>(); for (const w of words) { if (seen.has(w)) return w; seen.add(w); } return undefined;`',
            sol: `function firstRepeat(words: string[]): string | undefined {
  const seen = new Set<string>();
  for (const w of words) {
    if (seen.has(w)) return w;
    seen.add(w);
  }
  return undefined;
}

console.log(firstRepeat(["a", "b", "c", "b", "a"]));
console.log(firstRepeat(["x", "y"]));` }
        ]
      },
      {
        id: 'ts14l2', title: 'Data that doesn’t change', blurb: 'readonly lists, and new copies in place of changes',
        steps: [
          { t: 'learn', h: 'A list nobody can change', oops: true,
            md: '`readonly string[]` is a list that can be read, but not changed: no `push`, no `sort`, no setting an item. A function that takes one promises not to touch your list.',
            code: `function total(prices: readonly number[]): number {
  prices.push(0);
  return prices.reduce((a, b) => a + b, 0);
}

console.log(total([3, 4]));` },
          { t: 'learn', h: 'A new copy instead',
            md: 'Rather than change data, make a new copy with the change in it: spread the old values, and add or replace what’s new. The original stays as it was, which makes bugs far easier to find.',
            code: `type Cart = { readonly items: readonly string[]; readonly paid: boolean };

const cart: Cart = { items: ["tea"], paid: false };
const more: Cart = { ...cart, items: [...cart.items, "jam"] };
const done: Cart = { ...more, paid: true };
console.log(cart.items, more.items, done.paid, more.paid);` },
          { t: 'learn', h: 'Sorting without changing',
            md: '`sort` changes the list it’s called on. For a `readonly` list, copy it first, with `[...list]`, and sort the copy. Newer JavaScript has `toSorted`, which does both at once. It arrived in 2023, after the version Loop’s TypeScript knows, so here it’s refused.',
            code: `const scores: readonly number[] = [30, 10, 20];
const ordered = [...scores].sort((a, b) => a - b);
console.log(ordered, scores);` },
          { t: 'choice', q: 'Which of these is allowed on a `readonly number[]`?',
            opts: ['`list.map(n => n * 2)`', '`list.push(4)`', '`list.sort()`', '`list[0] = 1`'], a: 0,
            why: '`map` makes a new list and leaves the old one alone. The others change the list itself.' },
          { t: 'code', q: 'Write `addTag`, which takes a `Post` and a tag, and returns a new post with the tag added, leaving the original as it was.',
            starter: `type Post = { readonly title: string; readonly tags: readonly string[] };

function addTag() {
}

const p: Post = { title: "Hello", tags: ["news"] };
const q = addTag(p, "fun");
console.log(q.tags, p.tags);`,
            expect: "['news', 'fun'] ['news']",
            must: [[/addTag\s*\(\s*\w+\s*:\s*Post\s*,\s*\w+\s*:\s*string\s*\)\s*:\s*Post/, 'Type it: `function addTag(post: Post, tag: string): Post`.'], [/\.\.\.\s*\w+\.tags/, 'Copy the old tags with a spread: `[...post.tags, tag]`.']],
            nudge: 'Spread the post, and give it a new list of tags.',
            hint: '`return { ...post, tags: [...post.tags, tag] };`',
            sol: `type Post = { readonly title: string; readonly tags: readonly string[] };

function addTag(post: Post, tag: string): Post {
  return { ...post, tags: [...post.tags, tag] };
}

const p: Post = { title: "Hello", tags: ["news"] };
const q = addTag(p, "fun");
console.log(q.tags, p.tags);` },
          { t: 'fix', q: 'The type checker refuses `rename`, because it changes a `readonly` property. Make it return a new user instead, and print both names.',
            starter: `type User = { readonly id: number; readonly name: string };

function rename(u: User, name: string): User {
  u.name = name;
  return u;
}

const a: User = { id: 1, name: "Ann" };
const b = rename(a, "Annie");
console.log(a.name, b.name);`,
            expect: 'Ann Annie',
            must: [[/\.\.\.\s*u\b/, 'Make a new user with `{ ...u, name }`.']],
            nudge: 'Return a copy with the new name in it.',
            hint: '`return { ...u, name };`',
            sol: `type User = { readonly id: number; readonly name: string };

function rename(u: User, name: string): User {
  return { ...u, name };
}

const a: User = { id: 1, name: "Ann" };
const b = rename(a, "Annie");
console.log(a.name, b.name);` }
        ]
      },
      {
        id: 'ts14l3', title: 'Build: a typed reducer', blurb: 'Three stages: actions and a reducer, one more action with a check, and replaying a history', build: true,
        steps: [
          { t: 'learn', h: 'State that changes by the rules',
            md: 'A reducer takes the current state and an action, and returns the next state, without changing the old one. Every change is an action, so the whole history can be replayed. React’s `useReducer` and many app frameworks work this way.\n\nThe actions are a tagged union, so TypeScript knows exactly what each one carries. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. A `State` has a `count` and a `log` of strings. An `Action` is either `{ type: "add"; by: number }` or `{ type: "reset" }`. Write `reducer`, which returns a new state for each. Apply an add of 5 to a starting state, and print both counts.',
            starter: '',
            expect: '5 0',
            must: [[/type\s+Action\s*=/, 'Write the union `type Action = …`.'], [/reducer\s*\(\s*\w+\s*:\s*State\s*,\s*\w+\s*:\s*Action\s*\)\s*:\s*State/, 'Type it: `function reducer(s: State, a: Action): State`.'], [/\.\.\.\s*s\b/, 'Return a new state with a spread: `{ ...s, count: … }`.']],
            nudge: 'A `switch` on `a.type`, returning a new object for each case.',
            hint: '`case "add": return { ...s, count: s.count + a.by };` and `case "reset": return { ...s, count: 0 };`. Then `const next = reducer(start, { type: "add", by: 5 });` and `console.log(next.count, start.count);`.',
            sol: TS_RED1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a third action, `{ type: "note"; text: string }`, which adds its text to the log. Add a `never` check in the `default`. Note `five` on the new state, and print both logs.',
            starter: TS_RED1 + `\n`,
            expect: "5 0\n['five'] []",
            must: [[/type\s*:\s*"note"\s*;\s*text\s*:\s*string/, 'Add `{ type: "note"; text: string }` to the union.'], [/:\s*never\s*=/, 'Add the `never` check in the `default`.'], [/\[\s*\.\.\.\s*s\.log/, 'Make a new log with `[...s.log, a.text]`.']],
            nudge: 'Never `push` onto `s.log`: that would change the old state too.',
            hint: '`case "note": return { ...s, log: [...s.log, a.text] };` and `default: { const missed: never = a; return missed; }`.',
            sol: TS_RED2 },
          { t: 'code', carry: true, q: 'Stage 3. Make a `readonly` list of five actions, and write `replay`, which runs them all from the start state with `reduce`. Print the end state’s count and log, then the count after only the first three.',
            starter: TS_RED2 + `\n`,
            expect: "5 0\n['five'] []\n4 ['two']\n5",
            must: [[/readonly\s+Action\[\]/, 'Make the list `readonly Action[]`.'], [/replay\s*\(\s*\w+\s*:\s*readonly\s+Action\[\]\s*\)\s*:\s*State/, 'Type it: `function replay(list: readonly Action[]): State`.'], [/\.reduce\s*\(\s*reducer\s*,\s*start\s*\)/, 'Run them with `list.reduce(reducer, start)`.']],
            nudge: 'A reducer has exactly the shape `reduce` wants: the state so far, and the next item.',
            hint: 'The actions: add 2, note `two`, add 3, reset, add 4. `function replay(list: readonly Action[]): State { return list.reduce(reducer, start); }`. Then print `end.count, end.log`, and `replay(actions.slice(0, 3)).count`.',
            sol: TS_RED3,
            why: 'Because nothing is ever changed in place, any point in the history can be rebuilt by replaying the actions up to it. That’s how “undo” and time-travel debugging work.' }
        ]
      }
    ]
  },
  {
    id: 'ts15', title: 'Errors you can trust',
    lessons: [
      {
        id: 'ts15l1', title: 'Error classes', blurb: 'Errors of your own, told apart with instanceof',
        steps: [
          { t: 'learn', h: 'An error of your own',
            md: 'A class that `extends Error` is an error with a name and data of its own. `super(message)` hands the message to `Error`. Setting `name` makes it show up properly in messages.',
            code: `class NotFound extends Error {
  readonly id: number;
  constructor(id: number) {
    super("Nothing with id " + id);
    this.name = "NotFound";
    this.id = id;
  }
}

const e = new NotFound(7);
console.log(e.name, e.id, e.message);` },
          { t: 'learn', h: 'Telling them apart',
            md: '`instanceof` asks which class an error was made from, and narrows its type, so its own properties can be used. An error made from a subclass is still an `Error` too.',
            code: `class NotFound extends Error {
  readonly id: number;
  constructor(id: number) {
    super("Nothing with id " + id);
    this.name = "NotFound";
    this.id = id;
  }
}

function load(id: number): string {
  if (id > 10) throw new NotFound(id);
  return "item " + id;
}

try {
  console.log(load(3));
  console.log(load(42));
} catch (err) {
  if (err instanceof NotFound) console.log("No " + err.id);
  console.log(err instanceof Error);
}` },
          { t: 'choice', q: 'Why give an error class a `name`?',
            opts: ['So messages and logs say what kind of error it was', 'So `instanceof` can tell the classes apart', 'So it can be thrown like other errors', 'So TypeScript allows it in a `catch`'], a: 0,
            why: '`instanceof` works without it. The name is for people reading a message or a log.' },
          { t: 'code', q: 'Write `class TooBig extends Error`, with a `limit` property. Its message is `over the limit of` and the limit. `pack` throws one for a weight over 20.',
            starter: `function pack(kg: number): string {
  if (kg > 20) throw new TooBig(20);
  return "packed " + kg;
}

try {
  console.log(pack(5));
  console.log(pack(30));
} catch (err) {
  if (err instanceof TooBig) console.log(err.message, err.limit);
}`,
            expect: 'packed 5\nover the limit of 20 20',
            must: [[/class\s+TooBig\s+extends\s+Error/, 'Start with `class TooBig extends Error`.'], [/super\s*\(/, 'Hand the message to `Error` with `super(…)`.'], [/limit\s*:\s*number/, 'Give it `limit: number`, set in the constructor.']],
            nudge: 'Write the field first, then the constructor, which calls `super` before setting `this.limit`.',
            hint: '`class TooBig extends Error { readonly limit: number; constructor(limit: number) { super("over the limit of " + limit); this.name = "TooBig"; this.limit = limit; } }`',
            sol: `class TooBig extends Error {
  readonly limit: number;
  constructor(limit: number) {
    super("over the limit of " + limit);
    this.name = "TooBig";
    this.limit = limit;
  }
}

function pack(kg: number): string {
  if (kg > 20) throw new TooBig(20);
  return "packed " + kg;
}

try {
  console.log(pack(5));
  console.log(pack(30));
} catch (err) {
  if (err instanceof TooBig) console.log(err.message, err.limit);
}` },
          { t: 'code', q: 'Two kinds of error are given. In the `catch`, print `retry later` for a `Busy`, and `check the name` for a `BadName`.',
            starter: `class Busy extends Error {}
class BadName extends Error {}

function save(name: string): void {
  if (name === "") throw new BadName("empty");
  throw new Busy("server busy");
}

for (const n of ["", "Ann"]) {
  try {
    save(n);
  } catch (err) {
  }
}`,
            expect: 'check the name\nretry later',
            must: [[/instanceof\s+Busy/, 'Ask `err instanceof Busy`.'], [/instanceof\s+BadName/, 'Ask `err instanceof BadName`.']],
            nudge: 'Two `if`s inside the `catch`.',
            hint: '`if (err instanceof Busy) console.log("retry later"); if (err instanceof BadName) console.log("check the name");`',
            sol: `class Busy extends Error {}
class BadName extends Error {}

function save(name: string): void {
  if (name === "") throw new BadName("empty");
  throw new Busy("server busy");
}

for (const n of ["", "Ann"]) {
  try {
    save(n);
  } catch (err) {
    if (err instanceof Busy) console.log("retry later");
    if (err instanceof BadName) console.log("check the name");
  }
}` }
        ]
      },
      {
        id: 'ts15l2', title: 'catch gives unknown', blurb: 'Anything can be thrown, so check what you caught',
        steps: [
          { t: 'learn', h: 'Anything can be thrown', oops: true,
            md: 'JavaScript lets any value be thrown, not only errors. So in strict TypeScript, what `catch` receives is `unknown`, and has to be checked before it’s used.',
            code: `try {
  throw "a plain string";
} catch (err) {
  console.log(err.message);
}` },
          { t: 'learn', h: 'Check, then use',
            md: '`instanceof Error` narrows it to an error. For anything else, `String(err)` turns it into text safely.',
            code: `function describe(err: unknown): string {
  if (err instanceof Error) return "Error: " + err.message;
  return "Something odd: " + String(err);
}

for (const thing of [new Error("boom"), "oops", 42]) {
  try {
    throw thing;
  } catch (err) {
    console.log(describe(err));
  }
}` },
          { t: 'learn', h: 'finally, and throwing on',
            md: '`finally` runs whether or not there was an error, which suits tidying up. And a `catch` that can’t handle something can throw it on, with `throw err`, for code further out to deal with.',
            code: `function risky(n: number): number {
  try {
    if (n < 0) throw new RangeError("negative");
    return n * 2;
  } finally {
    console.log("tidied up after " + n);
  }
}

console.log(risky(4));
try {
  risky(-1);
} catch (err) {
  if (err instanceof RangeError) console.log("range: " + err.message);
  else throw err;
}` },
          { t: 'choice', q: 'In strict TypeScript, what is the type of `err` in `catch (err)`?',
            opts: ['`unknown`', '`Error`', '`any`', '`string`'], a: 0,
            why: 'Anything can be thrown, so TypeScript makes you check it first. (Without strict mode it’s `any`.)' },
          { t: 'code', q: 'Write `messageOf`, which takes an `unknown` and returns its message if it’s an `Error`, the text itself if it’s a string, and `unknown problem` otherwise.',
            starter: `function messageOf() {
}

console.log(messageOf(new TypeError("bad type")));
console.log(messageOf("no network"));
console.log(messageOf(404));`,
            expect: 'bad type\nno network\nunknown problem',
            must: [[/messageOf\s*\(\s*\w+\s*:\s*unknown\s*\)\s*:\s*string/, 'Type it: `function messageOf(err: unknown): string`.'], [/instanceof\s+Error/, 'Check for an error with `instanceof Error`.']],
            nudge: 'Two checks, then the fallback.',
            hint: '`if (err instanceof Error) return err.message; if (typeof err === "string") return err; return "unknown problem";`',
            sol: `function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "unknown problem";
}

console.log(messageOf(new TypeError("bad type")));
console.log(messageOf("no network"));
console.log(messageOf(404));` },
          { t: 'code', q: 'Write `attempt`, which runs a function, and returns `{ ok: true, value }` if it worked, or `{ ok: false, error }` with the error’s message if it threw. Make it generic, so the value keeps its type.',
            starter: `type Outcome<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function attempt() {
}

const a = attempt(() => 6 * 7);
const b = attempt((): number => { throw new Error("nope"); });
console.log(a.ok ? a.value + 1 : a.error);
console.log(b.ok ? b.value : b.error);`,
            expect: '43\nnope',
            must: [[/attempt\s*<\s*(\w+)\s*>\s*\(\s*\w+\s*:\s*\(\s*\)\s*=>\s*\1\s*\)\s*:\s*Outcome\s*<\s*\1\s*>/, 'Type it: `function attempt<T>(f: () => T): Outcome<T>`.'], [/catch\s*\(/, 'Catch the error with `try` and `catch`.']],
            nudge: 'In the `catch`, the error is `unknown`, so check it before reading `message`.',
            hint: '`try { return { ok: true, value: f() }; } catch (err) { return { ok: false, error: err instanceof Error ? err.message : String(err) }; }`',
            sol: `type Outcome<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function attempt<T>(f: () => T): Outcome<T> {
  try {
    return { ok: true, value: f() };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return { ok: false, error };
  }
}

const a = attempt(() => 6 * 7);
const b = attempt((): number => { throw new Error("nope"); });
console.log(a.ok ? a.value + 1 : a.error);
console.log(b.ok ? b.value : b.error);` }
        ]
      },
      {
        id: 'ts15l3', title: 'Build: a form checker', blurb: 'Three stages: rules for one value, rules made by functions, and a whole form', build: true,
        steps: [
          { t: 'learn', h: 'Every problem at once',
            md: 'A good form tells you everything that’s wrong in one go, not one problem per press of the button. This build collects problems rather than throwing them: each rule is a function that returns a problem, or `null`.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. A `Rule` is a function from a `string` to a `string | null`. Write the rule `required`, and `check`, which runs a list of rules on a value and returns every problem found. Check an empty value and `Ann`.',
            starter: '',
            expect: "['is required'] []",
            must: [[/type\s+Rule\s*=\s*\(\s*\w+\s*:\s*string\s*\)\s*=>\s*(string\s*\|\s*null|null\s*\|\s*string)/, 'Write `type Rule = (value: string) => string | null;`.'], [/check\s*\(\s*\w+\s*:\s*string\s*,\s*\w+\s*:\s*(Rule\[\]|readonly\s+Rule\[\]|Array<Rule>)\s*\)\s*:\s*(string\[\]|Array<string>)/, 'Type it: `function check(value: string, rules: Rule[]): string[]`.']],
            nudge: '`required` returns `"is required"` when the trimmed value is empty, and `null` when it’s fine.',
            hint: '`const required: Rule = v => v.trim() === "" ? "is required" : null;`. In `check`, push each non-null answer into a list. Then `console.log(check("", [required]), check("Ann", [required]));`.',
            sol: TS_VAL1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `minLength`, which takes a number and returns a rule saying `needs 4 or more letters`, with the real number. Write the rule `noSpaces`, saying `has a space`. Check `a b` against all three.',
            starter: TS_VAL1 + `\n`,
            expect: "['is required'] []\n['needs 4 or more letters', 'has a space']",
            must: [[/minLength\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*Rule/, 'Type it: `function minLength(n: number): Rule`.'], [/noSpaces\s*:\s*Rule/, 'Give `noSpaces` the type `Rule`.']],
            nudge: '`minLength` returns a new function, which remembers `n`.',
            hint: '``function minLength(n: number): Rule { return v => v.length < n ? `needs ${n} or more letters` : null; }``',
            sol: TS_VAL2 },
          { t: 'code', carry: true, q: 'Stage 3. A `Form` has a `name` and a `user`. Give each field its rules in a mapped type, and write `validate`, which returns the problems for each field that has any, as an `Errors<Form>`: a mapped type with an optional `string[]` for each key.',
            starter: TS_VAL2 + `\n`,
            expect: "['is required'] []\n['needs 4 or more letters', 'has a space']\n{user: ['has a space']}\n{}",
            must: [[/type\s+Errors\s*<\s*T\s*>\s*=\s*\{\s*\[\s*K\s+in\s+keyof\s+T\s*\]\s*\?\s*:\s*(string\[\]|Array<string>)\s*;?\s*\}/, 'Write `type Errors<T> = { [K in keyof T]?: string[] };`.'], [/validate\s*\(\s*\w+\s*:\s*Form\s*\)\s*:\s*Errors\s*<\s*Form\s*>/, 'Type it: `function validate(form: Form): Errors<Form>`.'], [/\[\s*K\s+in\s+keyof\s+Form\s*\]\s*:\s*(Rule\[\]|Array<Rule>)/, 'Give the rules the type `{ [K in keyof Form]: Rule[] }`.']],
            nudge: 'Go through the keys of the rules. `Object.keys` gives plain strings, so say they’re keys of `Form` with `as (keyof Form)[]`.',
            hint: 'The rules: `name: [required]` and `user: [required, minLength(3), noSpaces]`. In `validate`, for each key, `const errs = check(form[key], rules[key]); if (errs.length > 0) out[key] = errs;`.',
            sol: TS_VAL3,
            why: 'Add a field to `Form`, and TypeScript insists on rules for it too, because the rules are a mapped type over the form’s keys.' }
        ]
      }
    ]
  },
  {
    id: 'ts16', title: 'Code fit for a library',
    lessons: [
      {
        id: 'ts16l1', title: 'Overloads', blurb: 'One function, several exact signatures',
        steps: [
          { t: 'learn', h: 'More than one signature',
            md: 'An overload lists the ways a function can be called, each with its own exact types, above the one body that does the work. Callers see only the overloads, so each call gets the precise result type.',
            code: `function parse(text: string): number;
function parse(text: string[]): number[];
function parse(text: string | string[]): number | number[] {
  return Array.isArray(text) ? text.map(Number) : Number(text);
}

const one = parse("42");
const many = parse(["1", "2"]);
console.log(one + 1, many.length);` },
          { t: 'learn', h: 'Only what’s listed', oops: true,
            md: 'The body’s own signature isn’t one of the choices. A call that doesn’t match an overload is refused, even if the body could cope with it.',
            code: `function parse(text: string): number;
function parse(text: string[]): number[];
function parse(text: string | string[]): number | number[] {
  return Array.isArray(text) ? text.map(Number) : Number(text);
}

console.log(parse(42));` },
          { t: 'choice', q: 'Why use overloads rather than one signature with unions?',
            opts: ['So each call gets the exact result type for what it passed', 'So the function runs faster', 'So the body can be left out', 'So the function can be called without values'], a: 0,
            why: 'With one union signature, `parse("42")` would be `number | number[]`. With overloads, it’s simply `number`.' },
          { t: 'code', q: 'Give `double` two overloads: a `number` gives a `number`, and a `string` gives a `string`. The body doubles a number, or repeats a string twice.',
            starter: `function double(x: number | string): number | string {
  return typeof x === "number" ? x * 2 : x.repeat(2);
}

const n = double(21);
const s = double("ha");
console.log(n + 1, s.toUpperCase());`,
            expect: '43 HAHA',
            must: [[/function\s+double\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*number\s*;/, 'Add `function double(x: number): number;`.'], [/function\s+double\s*\(\s*\w+\s*:\s*string\s*\)\s*:\s*string\s*;/, 'Add `function double(x: string): string;`.']],
            nudge: 'Without overloads, `n + 1` is refused, because `n` might be a string.',
            hint: 'Above the body: `function double(x: number): number;` and `function double(x: string): string;`.',
            sol: `function double(x: number): number;
function double(x: string): string;
function double(x: number | string): number | string {
  return typeof x === "number" ? x * 2 : x.repeat(2);
}

const n = double(21);
const s = double("ha");
console.log(n + 1, s.toUpperCase());` },
          { t: 'code', q: 'Give `pick` two overloads: with one key it returns that one value, and with a list of keys it returns a list of values. Use them for a `Record<string, number>`.',
            starter: `type Prices = Record<string, number>;
const prices: Prices = { tea: 3, jam: 2, cake: 4 };

function pick(p: Prices, k: string | string[]): number | number[] {
  return Array.isArray(k) ? k.map(x => p[x]) : p[k];
}

console.log(pick(prices, "tea") * 2);
console.log(pick(prices, ["jam", "cake"]).join(" + "));`,
            expect: '6\n2 + 4',
            must: [[/function\s+pick\s*\(\s*\w+\s*:\s*Prices\s*,\s*\w+\s*:\s*string\s*\)\s*:\s*number\s*;/, 'Add `function pick(p: Prices, k: string): number;`.'], [/function\s+pick\s*\(\s*\w+\s*:\s*Prices\s*,\s*\w+\s*:\s*(string\[\]|Array<string>)\s*\)\s*:\s*(number\[\]|Array<number>)\s*;/, 'Add `function pick(p: Prices, k: string[]): number[];`.']],
            nudge: 'Two lines above the body, each ending in a semicolon.',
            hint: '`function pick(p: Prices, k: string): number;` and `function pick(p: Prices, k: string[]): number[];`',
            sol: `type Prices = Record<string, number>;
const prices: Prices = { tea: 3, jam: 2, cake: 4 };

function pick(p: Prices, k: string): number;
function pick(p: Prices, k: string[]): number[];
function pick(p: Prices, k: string | string[]): number | number[] {
  return Array.isArray(k) ? k.map(x => p[x]) : p[k];
}

console.log(pick(prices, "tea") * 2);
console.log(pick(prices, ["jam", "cake"]).join(" + "));` }
        ]
      },
      {
        id: 'ts16l2', title: 'Generics, further', blurb: 'Keys that must belong, defaults for type parameters, and types worked out from functions',
        steps: [
          { t: 'learn', h: 'Two parameters that agree',
            md: 'One type parameter can depend on another. `K extends keyof T` means the key must belong to whatever object was passed, and `T[K]` is the type of that property.',
            code: `function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map(item => item[key]);
}

const people = [{ name: "Ann", age: 31 }, { name: "Bo", age: 27 }];
const ages = pluck(people, "age");
console.log(ages, ages[0] + 1);` },
          { t: 'learn', h: 'A default',
            md: 'A type parameter can have a default, used when nothing says otherwise. `Box<T = string>` is a box of strings unless you ask for another kind.',
            code: `type Box<T = string> = { value: T };

const a: Box = { value: "text" };
const b: Box<number> = { value: 5 };
console.log(a.value, b.value);` },
          { t: 'learn', h: 'Types from a function',
            md: '`Parameters<F>` and `ReturnType<F>` work out a function’s parameter list and result as types, so other code can keep in step with it automatically.',
            code: `function makeUser(name: string, age: number) {
  return { name, age, joined: "today" };
}

type User = ReturnType<typeof makeUser>;
type Args = Parameters<typeof makeUser>;

const args: Args = ["Cy", 40];
const u: User = makeUser(...args);
console.log(u.joined, args.length);` },
          { t: 'choice', q: 'With `pluck<T, K extends keyof T>(items: T[], key: K)`, which call is refused, for a list of `{ name, age }`?',
            opts: ['`pluck(people, "email")`', '`pluck(people, "name")`', '`pluck(people, "age")`', '`pluck([], "length")`'], a: 0,
            why: '`"email"` isn’t a key of the items, so it doesn’t fit `keyof T`.' },
          { t: 'code', q: 'Write `sortBy`, which takes a list and a key of its items, and returns a sorted copy, smallest first. The key must belong to the items.',
            starter: `function sortBy() {
}

const pets = [{ name: "Rex", age: 4 }, { name: "Tib", age: 2 }];
console.log(sortBy(pets, "age").map(p => p.name));
console.log(sortBy(pets, "name").map(p => p.name));`,
            expect: "['Tib', 'Rex']\n['Rex', 'Tib']",
            must: [[/sortBy\s*<\s*(\w+)\s*,\s*(\w+)\s+extends\s+keyof\s+\1\s*>\s*\(\s*\w+\s*:\s*(readonly\s+)?\1\[\]\s*,\s*\w+\s*:\s*\2\s*\)\s*:\s*\1\[\]/, 'Type it: `function sortBy<T, K extends keyof T>(items: T[], key: K): T[]`.'], [/\[\s*\.\.\.\s*\w+\s*\]/, 'Sort a copy, made with `[...items]`.']],
            nudge: 'Compare `a[key]` and `b[key]` with `<` and `>`, returning -1, 1 or 0.',
            hint: '`return [...items].sort((a, b) => a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0);`',
            sol: `function sortBy<T, K extends keyof T>(items: T[], key: K): T[] {
  return [...items].sort((a, b) =>
    a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0);
}

const pets = [{ name: "Rex", age: 4 }, { name: "Tib", age: 2 }];
console.log(sortBy(pets, "age").map(p => p.name));
console.log(sortBy(pets, "name").map(p => p.name));` },
          { t: 'code', q: 'Write `memo`, which takes a function of one number, and returns a function with the same parameters and result that remembers its answers. Count how often the real function runs.',
            starter: `let runs = 0;
function slowSquare(n: number): number {
  runs++;
  return n * n;
}

const fast = memo(slowSquare);
console.log(fast(4), fast(4), fast(5), runs);`,
            expect: '16 16 25 2',
            must: [[/memo\s*<\s*(\w+)\s*>\s*\(\s*\w+\s*:\s*\(\s*\w+\s*:\s*number\s*\)\s*=>\s*\1\s*\)\s*:\s*\(\s*\w+\s*:\s*number\s*\)\s*=>\s*\1/, 'Type it: `function memo<R>(f: (n: number) => R): (n: number) => R`.'], [/new\s+Map\s*<\s*number\s*,\s*\w+\s*>/, 'Keep the answers in a `Map<number, R>`.']],
            nudge: 'The returned function checks the map first, and only calls `f` for a number it hasn’t seen.',
            hint: '`const seen = new Map<number, R>(); return n => { if (!seen.has(n)) seen.set(n, f(n)); return seen.get(n) as R; };`',
            sol: `let runs = 0;
function slowSquare(n: number): number {
  runs++;
  return n * n;
}

function memo<R>(f: (n: number) => R): (n: number) => R {
  const seen = new Map<number, R>();
  return n => {
    if (!seen.has(n)) seen.set(n, f(n));
    return seen.get(n) as R;
  };
}

const fast = memo(slowSquare);
console.log(fast(4), fast(4), fast(5), runs);` }
        ]
      },
      {
        id: 'ts16l3', title: 'Build: a typed event emitter', blurb: 'Three stages: on and emit, a way to stop listening, and once', build: true,
        steps: [
          { t: 'learn', h: 'Events, checked',
            md: 'Apps tell each other what happened with events: “a player joined”, “the score changed”. Each event carries something, and a typing mistake in an event’s name usually fails in silence.\n\nThis build makes an emitter whose event names and payloads are all checked, from one type that lists them. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. `Events` maps each event’s name to its payload: `join` carries a `string`, and `score` a `number`. Write the generic class `Emitter<E>`, with `on`, which adds a handler for an event, and `emit`, which calls every handler for it.',
            starter: '',
            expect: 'Hello, Ann\nScore: 10',
            must: [[/class\s+Emitter\s*<\s*E\s+extends\s+Record\s*<\s*string\s*,\s*unknown\s*>\s*>/, 'Start with `class Emitter<E extends Record<string, unknown>>`.'], [/on\s*<\s*K\s+extends\s+keyof\s+E\s*>\s*\(\s*\w+\s*:\s*K\s*,\s*\w+\s*:\s*Handler\s*<\s*E\s*\[\s*K\s*\]\s*>\s*\)/, 'Type `on` as `on<K extends keyof E>(name: K, h: Handler<E[K]>)`.'], [/emit\s*<\s*K\s+extends\s+keyof\s+E\s*>\s*\(\s*\w+\s*:\s*K\s*,\s*\w+\s*:\s*E\s*\[\s*K\s*\]\s*\)/, 'Type `emit` as `emit<K extends keyof E>(name: K, payload: E[K])`.']],
            nudge: 'Keep the handlers in a private mapped type: `{ [K in keyof E]?: Handler<E[K]>[] }`.',
            hint: '`type Handler<T> = (payload: T) => void;`. In `on`: `const list = this.handlers[name] ?? []; list.push(h); this.handlers[name] = list;`. In `emit`: `for (const h of this.handlers[name] ?? []) h(payload);`.',
            sol: TS_EMIT1 },
          { t: 'code', carry: true, q: 'Stage 2. Make `on` return a function that stops that handler: it removes it from the list. Add a second score handler that prints `Logged 10`. Then stop the first one, and emit a score of 20, which only the second hears.',
            starter: TS_EMIT1 + `\n`,
            expect: 'Hello, Ann\nScore: 10\nLogged 10\nLogged 20',
            must: [[/\)\s*:\s*\(\s*\)\s*=>\s*void\s*\{/, 'Make `on` return `() => void`.'], [/\.filter\s*\(/, 'Remove the handler with `filter`.'], [/stop\s*\(\s*\)/, 'Call the function `on` gave back.']],
            nudge: 'An arrow function inside `on` keeps `this`, `name` and `h`.',
            hint: '`return () => { this.handlers[name] = (this.handlers[name] ?? []).filter(x => x !== h); };`. Then `const stop = game.on("score", …)`, add `game.on("score", n => console.log("Logged " + n));`, and after the first score, `stop();` and `game.emit("score", 20);`.',
            sol: TS_EMIT2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `once`, which listens for an event only the first time it happens, using `on` and the function it returns. Listen once for `join`, then emit Bo and Cy joining.',
            starter: TS_EMIT2 + `\n`,
            expect: 'Hello, Ann\nScore: 10\nLogged 10\nLogged 20\nHello, Bo\nFirst in: Bo\nHello, Cy',
            must: [[/once\s*<\s*K\s+extends\s+keyof\s+E\s*>\s*\(\s*\w+\s*:\s*K\s*,\s*\w+\s*:\s*Handler\s*<\s*E\s*\[\s*K\s*\]\s*>\s*\)\s*:\s*void/, 'Type it: `once<K extends keyof E>(name: K, h: Handler<E[K]>): void`.'], [/this\.on\s*\(/, 'Build `once` from `this.on`.']],
            nudge: 'The handler given to `on` stops itself, then calls the real one.',
            hint: '`once<K extends keyof E>(name: K, h: Handler<E[K]>): void { const stop = this.on(name, payload => { stop(); h(payload); }); }`',
            sol: TS_EMIT3,
            why: 'That completes Level 4. Types that compute other types, data that never changes underneath you, errors you can tell apart, and generic code that checks every caller. Try `game.emit("score", "ten")`: it’s refused, because `score` carries a number.' }
        ]
      }
    ]
  }
);
