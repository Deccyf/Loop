/* TypeScript, Level 3 (units ts9 to ts12): classes, types made from other types, data from outside, and async code.
   The same rules as Levels 1 and 2. Loop removes types the way Node.js does, so no constructor parameter properties:
   every field is written out, and set in the constructor. */
var TS_BANK_TOP = `class Account {
  readonly owner: string;
  private balance: number = 0;

  constructor(owner: string) {
    this.owner = owner;
  }

  deposit(amount: number): void {
    if (amount > 0) this.balance += amount;
  }

  getBalance(): number {
    return this.balance;
  }
`;
var TS_BANK_W = `
  withdraw(amount: number): boolean {
    if (amount <= 0 || amount > this.balance) {
      return false;
    }
    this.balance -= amount;
    return true;
  }
`;
var TS_BANK_T = `
  transfer(to: Account, amount: number): boolean {
    if (!this.withdraw(amount)) return false;
    to.deposit(amount);
    return true;
  }
`;
var TS_BANK_RUN1 = `
const acc = new Account("Ann");
acc.deposit(50);
acc.deposit(-5);
console.log(acc.owner, acc.getBalance());
`;
var TS_BANK_RUN2 = `console.log(acc.withdraw(20), acc.withdraw(100));
console.log(acc.getBalance());
`;
var TS_BANK_RUN3 = `
const bo = new Account("Bo");
console.log(acc.transfer(bo, 25), acc.transfer(bo, 99));
console.log(acc.getBalance(), bo.getBalance());
`;
var TS_BANK1 = TS_BANK_TOP + `}\n` + TS_BANK_RUN1;
var TS_BANK2 = TS_BANK_TOP + TS_BANK_W + `}\n` + TS_BANK_RUN1 + TS_BANK_RUN2;
var TS_BANK3 = TS_BANK_TOP + TS_BANK_W + TS_BANK_T + `}\n` + TS_BANK_RUN1 + TS_BANK_RUN2 + TS_BANK_RUN3;

var TS_SET1 = `const defaults = {
  theme: "light",
  size: 14,
  sound: true,
  lang: "en",
};
type Settings = typeof defaults;

function load(saved: Partial<Settings>): Settings {
  return { ...defaults, ...saved };
}

console.log(load({ size: 18 }));
`;
var TS_SET_KEYS = `
const KEYS: (keyof Settings)[] =
  ["theme", "size", "sound", "lang"];
`;
var TS_SET2 = TS_SET1 + TS_SET_KEYS + `
function changed(s: Settings): (keyof Settings)[] {
  return KEYS.filter(k => s[k] !== defaults[k]);
}

console.log(changed(load({ size: 18, sound: false })));
`;
var TS_SET3 = TS_SET2 + `
function set<K extends keyof Settings>(
    s: Settings, k: K, v: Settings[K]): Settings {
  const out = { ...s };
  out[k] = v;
  return out;
}

let mine = load({ size: 18 });
mine = set(mine, "theme", "dark");
for (const k of changed(mine)) {
  console.log(k + ": " + mine[k]);
}
`;

var TS_SAVE1 = `type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function parse(text: string): Result<unknown> {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: "not JSON" };
  }
}

const a = parse('{"name": "Ann"}');
const b = parse("{oops");
console.log(a.ok, b.ok ? "fine" : b.error);
`;
var TS_SAVE2 = TS_SAVE1 + `
type Player = { name: string; score: number };

function isPlayer(x: unknown): x is Player {
  return typeof x === "object" && x !== null &&
    "name" in x && typeof x.name === "string" &&
    "score" in x && typeof x.score === "number";
}

function readPlayer(text: string): Result<Player> {
  const r = parse(text);
  if (!r.ok) return r;
  if (!isPlayer(r.value)) {
    return { ok: false, error: "not a player" };
  }
  return { ok: true, value: r.value };
}

const p = readPlayer('{"name": "Bo", "score": 12}');
console.log(p.ok ? p.value.score : p.error);
`;
var TS_SAVE3 = TS_SAVE2 + `
const saved = [
  '{"name": "Ann", "score": 31}',
  '{"name": "Cy"}',
  "{oops",
];
for (const text of saved) {
  const r = readPlayer(text);
  if (r.ok) {
    console.log(r.value.name + ": " + r.value.score);
  } else {
    console.log("skipped, " + r.error);
  }
}
`;

var TS_TODO_TYPES = `type Status = "todo" | "doing" | "done";
type Task = { id: number; title: string; status: Status };
`;
var TS_TODO_MARK = `
const MARK: Record<Status, string> = {
  todo: "[ ]", doing: "[~]", done: "[x]",
};
`;
var TS_TODO_CLASS = `
class TodoList {
  private tasks: Task[] = [];
  private nextId = 1;

  add(title: string): Task {
    const t: Task = {
      id: this.nextId++, title, status: "todo",
    };
    this.tasks.push(t);
    return t;
  }

  count(): number {
    return this.tasks.length;
  }
`;
var TS_TODO_MOVE = `
  move(id: number, status: Status): boolean {
    const t = this.tasks.find(x => x.id === id);
    if (t === undefined) return false;
    t.status = status;
    return true;
  }

  byStatus(status: Status): Task[] {
    return this.tasks.filter(x => x.status === status);
  }
`;
var TS_TODO_PRINT = `
  print(): void {
    for (const t of this.tasks) {
      console.log(MARK[t.status] + " " + t.title);
    }
  }
`;
var TS_TODO_RUN1 = `
const list = new TodoList();
list.add("Buy milk");
const t = list.add("Write tests");
console.log(list.count(), t.id, t.status);
`;
var TS_TODO_RUN2 = `console.log(list.move(2, "doing"), list.move(9, "done"));
console.log(list.byStatus("todo").map(x => x.title));
`;
var TS_TODO_RUN3 = `list.move(1, "done");
list.print();
`;
var TS_TODO1 = TS_TODO_TYPES + TS_TODO_CLASS + `}\n` + TS_TODO_RUN1;
var TS_TODO2 = TS_TODO_TYPES + TS_TODO_CLASS + TS_TODO_MOVE + `}\n` + TS_TODO_RUN1 + TS_TODO_RUN2;
var TS_TODO3 = TS_TODO_TYPES + TS_TODO_MARK + TS_TODO_CLASS + TS_TODO_MOVE + TS_TODO_PRINT + `}\n` + TS_TODO_RUN1 + TS_TODO_RUN2 + TS_TODO_RUN3;

var TS_WAIT = `function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
`;

COURSE_TS.units.push(
  {
    id: 'ts9', title: 'Classes',
    lessons: [
      {
        id: 'ts9l1', title: 'Classes with types', blurb: 'A blueprint for objects, with a type on every field',
        steps: [
          { t: 'learn', h: 'A class',
            md: 'A class is a blueprint: each object made from it gets the same fields and methods. In TypeScript, the fields are listed at the top with their types. The `constructor` runs when an object is made with `new`, and fills them in.',
            code: `class Dog {
  name: string;
  age: number;

  constructor(name: string, age: number) {
    this.name = name;
    this.age = age;
  }

  describe(): string {
    return this.name + " is " + this.age;
  }
}

const rex = new Dog("Rex", 4);
console.log(rex.describe());` },
          { t: 'learn', h: 'The class is a type too', oops: true,
            md: 'A class’s name works as a type, so a list can be a `Dog[]`. The constructor’s parameters are checked like any function’s: a string where it asks for a number is refused.',
            code: `class Dog {
  name: string;
  age: number;

  constructor(name: string, age: number) {
    this.name = name;
    this.age = age;
  }
}

const dogs: Dog[] = [new Dog("Rex", 4)];
dogs.push(new Dog("Tib", "two"));` },
          { t: 'learn', h: 'Starting values',
            md: 'A field can be given its starting value where it’s listed, so the constructor doesn’t have to.\n\nYou may see a shortcut elsewhere: `constructor(public name: string)`, which makes the field and fills it in one go. Loop runs TypeScript the way Node.js does, by removing the types, and that shortcut isn’t just a type, so it isn’t allowed here. Writing the field out works everywhere.',
            code: `class Dog {
  name: string;
  tricks: string[] = [];

  constructor(name: string) {
    this.name = name;
  }

  learn(trick: string): void {
    this.tricks.push(trick);
  }
}

const rex = new Dog("Rex");
rex.learn("sit");
rex.learn("roll over");
console.log(rex.name, rex.tricks.length);` },
          { t: 'choice', q: 'Inside a method, what does `this.age` mean?',
            opts: ['The `age` of the object the method was called on', 'The `age` of the class itself', 'A new variable called `age`', 'The `age` of the last object that was made'], a: 0,
            why: '`rex.describe()` runs `describe` with `this` set to `rex`, so `this.age` is Rex’s age.' },
          { t: 'blank', q: 'Fill in the constructor', code: `class Book {
  title: string;

  constructor(title: ___) {
    ___.title = title;
  }
}`, gaps: ['string', 'this'],
            opts: ['string', 'this', 'Book', 'self'],
            why: 'The parameter needs its type, and `this.title` is the field on the new object.' },
          { t: 'code', q: 'Write a class `Rect` with `w` and `h` fields, a constructor that sets them, and a method `area` that returns `w` times `h`. Make one 3 by 4, and print its area.',
            starter: '',
            expect: '12',
            must: [[/class\s+Rect\b/, 'Start with `class Rect {`.'], [/\bw\s*:\s*number\s*;/, 'List the fields with their types: `w: number;` and `h: number;`.'], [/area\s*\(\s*\)\s*:\s*number/, 'Give `area` a return type: `area(): number`.'], [/new\s+Rect\s*\(/, 'Make one with `new Rect(3, 4)`.']],
            nudge: 'Two fields, a constructor with two parameters, and one method.',
            hint: '`class Rect { w: number; h: number; constructor(w: number, h: number) { this.w = w; this.h = h; } area(): number { return this.w * this.h; } }`, then `console.log(new Rect(3, 4).area());`.',
            sol: `class Rect {
  w: number;
  h: number;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
  }

  area(): number {
    return this.w * this.h;
  }
}

console.log(new Rect(3, 4).area());` },
          { t: 'code', q: 'Give `Counter` two methods: `up`, which adds one to `count`, and `reset`, which puts it back to 0. Neither returns anything.',
            starter: `class Counter {
  count: number = 0;
}

const c = new Counter();
c.up();
c.up();
c.up();
console.log(c.count);
c.reset();
console.log(c.count);`,
            expect: '3\n0',
            must: [[/up\s*\(\s*\)\s*:\s*void/, 'Give `up` the return type `void`: `up(): void`.'], [/reset\s*\(\s*\)\s*:\s*void/, 'Give `reset` the return type `void`.'], [/this\.count\s*(\+\+|\+=\s*1|=\s*this\.count\s*\+\s*1)/, 'Inside `up`, add one to `this.count`.']],
            nudge: 'Both methods go inside the class, after the field.',
            hint: '`up(): void { this.count++; }` and `reset(): void { this.count = 0; }`',
            sol: `class Counter {
  count: number = 0;

  up(): void {
    this.count++;
  }

  reset(): void {
    this.count = 0;
  }
}

const c = new Counter();
c.up();
c.up();
c.up();
console.log(c.count);
c.reset();
console.log(c.count);` }
        ]
      },
      {
        id: 'ts9l2', title: 'Private, readonly and interfaces', blurb: 'Fields that can’t change, fields only the class can touch, and promises a class keeps',
        steps: [
          { t: 'learn', h: 'readonly', oops: true,
            md: '`readonly` means set once, where it’s listed or in the constructor, and never again. A ticket’s number shouldn’t change after it’s printed.',
            code: `class Ticket {
  readonly id: number;

  constructor(id: number) {
    this.id = id;
  }
}

const t = new Ticket(7);
t.id = 8;` },
          { t: 'learn', h: 'private',
            md: '`private` means only the class’s own methods can use a field. The balance below can only change through `deposit`, which refuses amounts below nought, so no other code can put it in a mess.',
            code: `class Account {
  private balance: number = 0;

  deposit(amount: number): void {
    if (amount > 0) this.balance += amount;
  }

  getBalance(): number {
    return this.balance;
  }
}

const acc = new Account();
acc.deposit(30);
acc.deposit(-500);
console.log(acc.getBalance());` },
          { t: 'learn', h: 'Reaching in', oops: true,
            md: 'Code outside the class that tries to use a private field is refused.',
            code: `class Account {
  private balance: number = 0;
}

const acc = new Account();
acc.balance = 1000000;` },
          { t: 'choice', q: 'Why make `balance` private?',
            opts: ['So it can only change through methods that check the amounts', 'So it uses less memory', 'So that the class’s own methods can’t read it', 'So it’s hidden while the program runs'], a: 0,
            why: 'A private field keeps its rules in one place. It’s TypeScript that enforces it, before the code runs. JavaScript has private fields of its own too, written with `#`, which stay private even while it runs.' },
          { t: 'learn', h: 'interface and implements',
            md: 'An `interface` names a shape, much like `type`. A class can promise to fit it with `implements`, and TypeScript checks the promise. Then different classes can share a list, and the loop only uses what the interface promises.',
            code: `interface Shape {
  name: string;
  area(): number;
}

class Square implements Shape {
  name = "square";
  side: number;

  constructor(side: number) {
    this.side = side;
  }

  area(): number {
    return this.side ** 2;
  }
}

const shapes: Shape[] = [new Square(3), new Square(5)];
for (const s of shapes) console.log(s.name, s.area());` },
          { t: 'code', q: 'Anyone can set the thermostat to anything. Make `target` private, and add `set`, which only accepts a target from 10 to 30, and `get`, which returns it.',
            starter: `class Thermostat {
  target: number = 20;
}

const t = new Thermostat();
t.set(25);
t.set(90);
console.log(t.get());`,
            expect: '25',
            must: [[/private\s+target\s*:\s*number/, 'Make the field private: `private target: number = 20;`.'], [/set\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*void/, 'Type `set`: `set(t: number): void`.'], [/get\s*\(\s*\)\s*:\s*number/, 'Type `get`: `get(): number`.']],
            nudge: '`set` changes `this.target` only when the new value is in range.',
            hint: '`set(t: number): void { if (t >= 10 && t <= 30) this.target = t; }` and `get(): number { return this.target; }`',
            sol: `class Thermostat {
  private target: number = 20;

  set(t: number): void {
    if (t >= 10 && t <= 30) this.target = t;
  }

  get(): number {
    return this.target;
  }
}

const t = new Thermostat();
t.set(25);
t.set(90);
console.log(t.get());` },
          { t: 'code', q: 'Write a class `Circle` that implements `Shape`, with a radius `r`. Its `name` is `circle`, and its area is 3.14 times `r` squared, rounded. Then add a circle of radius 2 to the list.',
            starter: `interface Shape {
  name: string;
  area(): number;
}

class Square implements Shape {
  name = "square";
  side: number;

  constructor(side: number) {
    this.side = side;
  }

  area(): number {
    return this.side ** 2;
  }
}

const shapes: Shape[] = [new Square(3)];
for (const s of shapes) console.log(s.name, s.area());`,
            expect: 'square 9\ncircle 13',
            must: [[/class\s+Circle\s+implements\s+Shape/, 'Start with `class Circle implements Shape {`.'], [/new\s+Circle\s*\(\s*2\s*\)/, 'Add `new Circle(2)` to the list.']],
            nudge: 'Copy the shape of `Square`, and change what’s inside.',
            hint: '`class Circle implements Shape { name = "circle"; r: number; constructor(r: number) { this.r = r; } area(): number { return Math.round(3.14 * this.r ** 2); } }`',
            sol: `interface Shape {
  name: string;
  area(): number;
}

class Square implements Shape {
  name = "square";
  side: number;

  constructor(side: number) {
    this.side = side;
  }

  area(): number {
    return this.side ** 2;
  }
}

class Circle implements Shape {
  name = "circle";
  r: number;

  constructor(r: number) {
    this.r = r;
  }

  area(): number {
    return Math.round(3.14 * this.r ** 2);
  }
}

const shapes: Shape[] = [new Square(3), new Circle(2)];
for (const s of shapes) console.log(s.name, s.area());` }
        ]
      },
      {
        id: 'ts9l3', title: 'Build: a bank account', blurb: 'Three stages: deposits, withdrawals, and transfers', build: true,
        steps: [
          { t: 'learn', h: 'Money with rules',
            md: 'A bank account has rules: the owner never changes, the balance never goes below nought, and money only moves through the account’s own methods. A class with `readonly` and `private` fields keeps all three.\n\nIt’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write a class `Account` with a `readonly` owner, a `private` balance that starts at 0, a constructor that takes the owner, `deposit`, which ignores amounts of 0 or below, and `getBalance`. Run the lines in the hint.',
            starter: '',
            expect: 'Ann 50',
            must: [[/class\s+Account\b/, 'Start with `class Account {`.'], [/readonly\s+owner\s*:\s*string/, 'The owner never changes: `readonly owner: string;`.'], [/private\s+balance\s*:\s*number/, 'Only the class may change the balance: `private balance: number = 0;`.'], [/deposit\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*void/, 'Type `deposit`: `deposit(amount: number): void`.'], [/getBalance\s*\(\s*\)\s*:\s*number/, 'Type `getBalance`: `getBalance(): number`.']],
            nudge: '`deposit` only adds when the amount is above nought.',
            hint: 'Inside `deposit`: `if (amount > 0) this.balance += amount;`. At the bottom: `const acc = new Account("Ann");`, `acc.deposit(50);`, `acc.deposit(-5);` and `console.log(acc.owner, acc.getBalance());`.',
            sol: TS_BANK1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `withdraw` to the class. It takes an amount, and returns `false` without changing anything if the amount is 0 or below, or more than the balance. Otherwise it takes the money out and returns `true`. Print what two withdrawals return, then the balance.',
            starter: TS_BANK1 + `\n`,
            expect: 'Ann 50\ntrue false\n30',
            must: [[/withdraw\s*\(\s*\w+\s*:\s*number\s*\)\s*:\s*boolean/, 'Type it: `withdraw(amount: number): boolean`.'], [/this\.balance\s*-=|this\.balance\s*=\s*this\.balance\s*-/, 'Take the money out of `this.balance`.']],
            nudge: 'Check the two ways it can fail first, and return `false` for either.',
            hint: '`if (amount <= 0 || amount > this.balance) return false; this.balance -= amount; return true;`. Then `console.log(acc.withdraw(20), acc.withdraw(100));` and `console.log(acc.getBalance());`.',
            sol: TS_BANK2 },
          { t: 'code', carry: true, q: 'Stage 3. Add `transfer`, which takes another `Account` and an amount. It withdraws from this account, and only if that worked, deposits in the other, returning whether it happened. Make an account for Bo, try two transfers, and print both balances.',
            starter: TS_BANK2 + `\n`,
            expect: 'Ann 50\ntrue false\n30\ntrue false\n5 25',
            must: [[/transfer\s*\(\s*\w+\s*:\s*Account\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*boolean/, 'Type it: `transfer(to: Account, amount: number): boolean`.'], [/this\.withdraw\s*\(/, 'Use `this.withdraw`, so its checks apply to transfers too.']],
            nudge: 'If the withdrawal fails, stop there. Bo’s balance is private, so use his `deposit`.',
            hint: '`if (!this.withdraw(amount)) return false; to.deposit(amount); return true;`. Then `const bo = new Account("Bo");`, `console.log(acc.transfer(bo, 25), acc.transfer(bo, 99));` and `console.log(acc.getBalance(), bo.getBalance());`.',
            sol: TS_BANK3,
            why: 'The class can reach Bo’s private balance, because it’s the same class, but using his `deposit` keeps every rule in one place. Nothing outside the class can move money any other way.' }
        ]
      }
    ]
  },
  {
    id: 'ts10', title: 'Types from other types',
    lessons: [
      {
        id: 'ts10l1', title: 'keyof and typeof', blurb: 'Types worked out from a value, and from another type’s keys',
        steps: [
          { t: 'learn', h: 'typeof, for a type',
            md: 'After `type`, the word `typeof` takes a value’s type. Make the value first, and its type comes free, and always matches.',
            code: `const start = { lives: 3, level: 1, name: "Ann" };
type Game = typeof start;

const next: Game = { ...start, level: 2 };
console.log(next.level, next.lives);` },
          { t: 'learn', h: 'keyof',
            md: '`keyof` gives the names of a type’s properties, as a union of exact words. `keyof Game` is `"lives" | "level" | "name"`, so a parameter of that type only accepts real keys.',
            code: `const start = { lives: 3, level: 1, name: "Ann" };
type Game = typeof start;

function show(g: Game, k: keyof Game): void {
  console.log(k + ": " + g[k]);
}

show(start, "lives");
show(start, "name");` },
          { t: 'learn', h: 'A key that isn’t there', oops: true,
            md: 'Ask for a key the type doesn’t have, and the call is refused before it runs.',
            code: `const start = { lives: 3, level: 1, name: "Ann" };
type Game = typeof start;

function show(g: Game, k: keyof Game): void {
  console.log(k + ": " + g[k]);
}

show(start, "score");` },
          { t: 'choice', q: 'With `type P = { x: number; y: number }`, what is `keyof P`?',
            opts: ['`"x" | "y"`', '`number`', '`["x", "y"]`', '`string`'], a: 0,
            why: '`keyof` gives the property names, as a union of exact words.' },
          { t: 'learn', h: 'Each key’s own type',
            md: '`Game["lives"]` is the type of the `lives` property: `number`. With a type parameter for the key, a function can return exactly the right type for whichever key it’s given.',
            code: `const start = { lives: 3, level: 1, name: "Ann" };
type Game = typeof start;

function get<K extends keyof Game>(
    g: Game, k: K): Game[K] {
  return g[k];
}

console.log(get(start, "lives") + 1);
console.log(get(start, "name").toUpperCase());` },
          { t: 'fix', q: 'TypeScript refuses `rex[f]`, because `f` could be any string at all. Give `fields` a type, so that it can only hold keys of `Pet`.',
            starter: `type Pet = { name: string; age: number; kind: string };

const rex: Pet = { name: "Rex", age: 4, kind: "dog" };
const fields = ["name", "kind"];
for (const f of fields) {
  console.log(f + ": " + rex[f]);
}`,
            expect: 'name: Rex\nkind: dog',
            must: [[/fields\s*:\s*(\(\s*keyof\s+Pet\s*\)\s*\[\]|Array\s*<\s*keyof\s+Pet\s*>)/, 'Give it the type `(keyof Pet)[]`.']],
            mustNot: [[/\bas\b/, 'A type on `fields` does this without `as`.']],
            nudge: 'A list of keys of `Pet`. The brackets matter: `(keyof Pet)[]`.',
            hint: '`const fields: (keyof Pet)[] = ["name", "kind"];`',
            sol: `type Pet = { name: string; age: number; kind: string };

const rex: Pet = { name: "Rex", age: 4, kind: "dog" };
const fields: (keyof Pet)[] = ["name", "kind"];
for (const f of fields) {
  console.log(f + ": " + rex[f]);
}` },
          { t: 'code', q: 'Write `pick`, which takes a `Settings` object and one of its keys, and returns that setting, keeping its own type. Use a type parameter that extends `keyof Settings`.',
            starter: `type Settings = { theme: string; size: number };
const s: Settings = { theme: "dark", size: 14 };

function pick() {
}

console.log(pick(s, "size") + 2);
console.log(pick(s, "theme").toUpperCase());`,
            expect: '16\nDARK',
            must: [[/pick\s*<\s*(\w+)\s+extends\s+keyof\s+Settings\s*>\s*\(\s*\w+\s*:\s*Settings\s*,\s*\w+\s*:\s*\1\s*\)\s*:\s*Settings\s*\[\s*\1\s*\]/, 'Type it: `function pick<K extends keyof Settings>(s: Settings, k: K): Settings[K]`.']],
            nudge: 'Without the type parameter, the result could be a string or a number, and neither line below would be allowed.',
            hint: '`function pick<K extends keyof Settings>(s: Settings, k: K): Settings[K] { return s[k]; }`',
            sol: `type Settings = { theme: string; size: number };
const s: Settings = { theme: "dark", size: 14 };

function pick<K extends keyof Settings>(
    s: Settings, k: K): Settings[K] {
  return s[k];
}

console.log(pick(s, "size") + 2);
console.log(pick(s, "theme").toUpperCase());` }
        ]
      },
      {
        id: 'ts10l2', title: 'Utility types', blurb: 'Partial, Pick, Omit and Readonly: new types made from old ones',
        steps: [
          { t: 'learn', h: 'Partial',
            md: 'TypeScript has generic types built in for making new types from old. `Partial<User>` is a `User` with every property optional: just right for a set of changes.\n\nLoop prints an object as `{name: \'Ann\'}`. Node.js puts spaces inside the curly brackets: `{ name: \'Ann\' }`.',
            code: `type User = { name: string; town: string; age: number };

function update(u: User, changes: Partial<User>): User {
  return { ...u, ...changes };
}

const ann: User = {
  name: "Ann", town: "Ripon", age: 31,
};
console.log(update(ann, { town: "York" }));` },
          { t: 'learn', h: 'Pick and Omit',
            md: '`Pick` keeps only the properties you name. `Omit` keeps all but those you name. Both stay in step with the original: add a property to `User`, and `Omit<User, "age">` gains it too.',
            code: `type User = { name: string; town: string; age: number };
type Card = Pick<User, "name" | "town">;
type NoAge = Omit<User, "age">;

const c: Card = { name: "Bo", town: "Ely" };
const n: NoAge = { name: "Cy", town: "Hull" };
console.log(c.town, n.name);` },
          { t: 'learn', h: 'Readonly', oops: true,
            md: '`Readonly<User>` is a `User` that can’t be changed once it’s made.',
            code: `type User = { name: string; town: string; age: number };

const fixed: Readonly<User> = {
  name: "Ann", town: "Ripon", age: 31,
};
fixed.age = 32;` },
          { t: 'choice', q: '`type User = { id: number; name: string; email: string }`. Which type means a `User` without its `id`?',
            opts: ['`Omit<User, "id">`', '`Pick<User, "id">`', '`Partial<User>`', '`Readonly<User>`'], a: 0,
            why: '`Omit` leaves out the properties you name. `Pick<User, "id">` would be the opposite: only the `id`.' },
          { t: 'blank', q: 'Allow any of the properties to be left out of the changes', code: `function patch(u: User, changes: ___<User>): User {
  return { ...u, ...changes };
}`, gaps: ['Partial'],
            opts: ['Partial', 'Pick', 'Omit', 'Readonly'],
            why: '`Partial` makes every property optional, so `{ town: "York" }` on its own is allowed.' },
          { t: 'code', q: 'Write `create`, which takes a new user’s details, everything but the `id`, and returns a full `User` with the next id. Use `Omit` for the parameter’s type.',
            starter: `type User = { id: number; name: string; town: string };
let nextId = 1;

function create() {
}

const a = create({ name: "Ann", town: "Ripon" });
const b = create({ name: "Bo", town: "Ely" });
console.log(a.id, b.id, b.name);`,
            expect: '1 2 Bo',
            must: [[/create\s*\(\s*\w+\s*:\s*Omit\s*<\s*User\s*,\s*"id"\s*>\s*\)\s*:\s*User/, 'Type it: `function create(details: Omit<User, "id">): User`.'], [/nextId\s*(\+\+|\+=)/, 'Move `nextId` on each time.']],
            nudge: 'Spread the details into a new object, alongside the id.',
            hint: '`return { id: nextId++, ...details };`',
            sol: `type User = { id: number; name: string; town: string };
let nextId = 1;

function create(details: Omit<User, "id">): User {
  return { id: nextId++, ...details };
}

const a = create({ name: "Ann", town: "Ripon" });
const b = create({ name: "Bo", town: "Ely" });
console.log(a.id, b.id, b.name);` },
          { t: 'code', q: 'Write `card`, which takes a `User` and returns only its name and town. Use `Pick` for the return type.',
            starter: `type User = { id: number; name: string; town: string };

function card() {
}

const ann: User = { id: 1, name: "Ann", town: "Ripon" };
console.log(card(ann));`,
            expect: "{name: 'Ann', town: 'Ripon'}",
            must: [[/card\s*\(\s*\w+\s*:\s*User\s*\)\s*:\s*Pick\s*<\s*User\s*,\s*("name"\s*\|\s*"town"|"town"\s*\|\s*"name")\s*>/, 'Type it: `function card(u: User): Pick<User, "name" | "town">`.']],
            nudge: 'Return a new object with just the two properties.',
            hint: '`return { name: u.name, town: u.town };`',
            sol: `type User = { id: number; name: string; town: string };

function card(u: User): Pick<User, "name" | "town"> {
  return { name: u.name, town: u.town };
}

const ann: User = { id: 1, name: "Ann", town: "Ripon" };
console.log(card(ann));` }
        ]
      },
      {
        id: 'ts10l3', title: 'Build: settings with defaults', blurb: 'Three stages: fill in the gaps, find what changed, and change one safely', build: true,
        steps: [
          { t: 'learn', h: 'Saved settings',
            md: 'An app keeps default settings, and saves only the ones you change. This build fills in the rest from the defaults, finds what you changed, and changes one setting with its type checked.\n\nThe type of the settings comes from the defaults themselves, with `typeof`. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make `defaults`: a light `theme`, a `size` of 14, `sound` on, and `lang` of `en`. Make `Settings` its type, with `typeof`. Write `load`, which takes some saved settings, any of them, and returns a full set, using the defaults for the rest.',
            starter: '',
            expect: "{theme: 'light', size: 18, sound: true, lang: 'en'}",
            must: [[/type\s+Settings\s*=\s*typeof\s+defaults/, 'Take the type from the value: `type Settings = typeof defaults;`.'], [/load\s*\(\s*\w+\s*:\s*Partial\s*<\s*Settings\s*>\s*\)\s*:\s*Settings/, 'Type it: `function load(saved: Partial<Settings>): Settings`.']],
            nudge: 'Spread the defaults first, then the saved settings over the top.',
            hint: '`return { ...defaults, ...saved };`, then `console.log(load({ size: 18 }));`.',
            sol: TS_SET1 },
          { t: 'code', carry: true, q: 'Stage 2. A list of every key, typed with `keyof`, has been added. Write `changed`, which returns the keys whose value differs from the default. Print what changed when the size is 18 and the sound is off.',
            starter: TS_SET1 + TS_SET_KEYS,
            expect: "{theme: 'light', size: 18, sound: true, lang: 'en'}\n['size', 'sound']",
            must: [[/changed\s*\(\s*\w+\s*:\s*Settings\s*\)\s*:\s*(\(\s*keyof\s+Settings\s*\)\s*\[\]|Array\s*<\s*keyof\s+Settings\s*>)/, 'Type it: `function changed(s: Settings): (keyof Settings)[]`.'], [/KEYS/, 'Go through `KEYS`.']],
            nudge: '`filter` keeps the keys where `s[k]` isn’t the same as `defaults[k]`.',
            hint: '`return KEYS.filter(k => s[k] !== defaults[k]);`, then `console.log(changed(load({ size: 18, sound: false })));`.',
            sol: TS_SET2 },
          { t: 'code', carry: true, q: 'Stage 3. Write `set`, which takes some settings, a key and a value of the right type for that key, and returns new settings with that one changed. Then start from a size of 18, set the theme to `dark`, and print each changed key with its value.',
            starter: TS_SET2 + `\n`,
            expect: "{theme: 'light', size: 18, sound: true, lang: 'en'}\n['size', 'sound']\ntheme: dark\nsize: 18",
            must: [[/set\s*<\s*(\w+)\s+extends\s+keyof\s+Settings\s*>\s*\(\s*\w+\s*:\s*Settings\s*,\s*\w+\s*:\s*\1\s*,\s*\w+\s*:\s*Settings\s*\[\s*\1\s*\]\s*\)\s*:\s*Settings/, 'Type it: `function set<K extends keyof Settings>(s: Settings, k: K, v: Settings[K]): Settings`.'], [/changed\s*\(\s*mine\s*\)|changed\s*\(\s*\w+\s*\)\s*\)\s*\{/, 'Print the keys that `changed` finds.']],
            nudge: 'Copy the settings with a spread, change the one key, and return the copy. The old settings stay as they were.',
            hint: '`const out = { ...s }; out[k] = v; return out;`. Then `let mine = load({ size: 18 });`, `mine = set(mine, "theme", "dark");` and `for (const k of changed(mine)) console.log(k + ": " + mine[k]);`.',
            sol: TS_SET3,
            why: 'Try `set(mine, "size", "big")`: it’s refused, because `Settings["size"]` is a number. One type, worked out from the defaults, checks every setting the app will ever save.' }
        ]
      }
    ]
  },
  {
    id: 'ts11', title: 'Data from outside',
    lessons: [
      {
        id: 'ts11l1', title: 'unknown', blurb: 'A value you know nothing about, checked before it’s used',
        steps: [
          { t: 'learn', h: 'any turns checking off', oops: true,
            md: 'Data from outside your program, such as a saved file or a reply from a server, could be anything. `JSON.parse` gives back `any`, which switches checking off completely. A typing mistake sails through, and the program falls over with a TypeError when it runs.',
            code: `const data = JSON.parse('{"name": "Ann"}');
console.log(data.nmae.toUpperCase());` },
          { t: 'learn', h: 'unknown, the safe one', oops: true,
            md: '`unknown` also accepts anything, but it’s the careful twin: you can’t use the value at all until you’ve checked what it is.',
            code: `const data: unknown = JSON.parse('{"name": "Ann"}');
console.log(data.name);` },
          { t: 'learn', h: 'Checking it',
            md: '`typeof`, `Array.isArray` and `in` all narrow an `unknown`, a step at a time. For an object: is it an object, is it not `null`, does it have the property, and is the property the right type?',
            code: `const data: unknown = JSON.parse('{"name": "Ann"}');

if (typeof data === "object" && data !== null &&
    "name" in data && typeof data.name === "string") {
  console.log(data.name.toUpperCase());
} else {
  console.log("not what I expected");
}` },
          { t: 'choice', q: 'Which type is safer for data from outside your program?',
            opts: ['`unknown`, because it must be checked before it’s used', '`any`, because it accepts everything', '`string`, because JSON is text', '`object`, because it’s usually an object'], a: 0,
            why: 'Both accept anything. `any` then lets you do anything with it, while `unknown` makes you check first.' },
          { t: 'code', q: 'Write `toNumber`, which takes an `unknown`. It returns the value itself if it’s a number, its length if it’s a string, and 0 for anything else.',
            starter: `function toNumber() {
}

console.log(toNumber(42));
console.log(toNumber("four"));
console.log(toNumber(null));`,
            expect: '42\n4\n0',
            must: [[/toNumber\s*\(\s*\w+\s*:\s*unknown\s*\)\s*:\s*number/, 'Type it: `function toNumber(x: unknown): number`.'], [/typeof\s+\w+\s*===?\s*"number"|switch\s*\(\s*typeof\s+\w+\s*\)/, 'Check for a number with `typeof x === "number"`.']],
            nudge: 'Two `typeof` checks, then 0 for whatever is left.',
            hint: '`if (typeof x === "number") return x; if (typeof x === "string") return x.length; return 0;`',
            sol: `function toNumber(x: unknown): number {
  if (typeof x === "number") return x;
  if (typeof x === "string") return x.length;
  return 0;
}

console.log(toNumber(42));
console.log(toNumber("four"));
console.log(toNumber(null));` },
          { t: 'fix', q: 'This reads a saved score, and uses it without checking. Add one to it only if it’s a number, and print `no score` if it isn’t.',
            starter: `const saved: unknown = JSON.parse("41");
console.log(saved + 1);`,
            expect: '42',
            vary: { name: 'saved', cases: [['JSON.parse("9")', '10'], ['JSON.parse("[41]")', 'no score']] },
            must: [[/typeof\s+saved\s*===?\s*"number"|typeof\s+saved\s*!==?\s*"number"/, 'Check it with `typeof saved === "number"`.']],
            nudge: 'An `if` with `typeof`, and two different things to print.',
            hint: '`if (typeof saved === "number") console.log(saved + 1); else console.log("no score");`',
            sol: `const saved: unknown = JSON.parse("41");
if (typeof saved === "number") {
  console.log(saved + 1);
} else {
  console.log("no score");
}` }
        ]
      },
      {
        id: 'ts11l2', title: 'Type guards', blurb: 'Functions that check a type, and tell TypeScript what they found',
        steps: [
          { t: 'learn', h: 'A check, moved into a function', oops: true,
            md: 'A check worth keeping goes into a function. But a function whose return type says `boolean` only tells TypeScript “yes or no”, not what it checked, so the narrowing is lost. (Since version 5.5, leaving the return type off a check this simple lets TypeScript work the guard out itself. Writing it, as on the next card, says what you mean.)',
            code: `function isText(x: unknown): boolean {
  return typeof x === "string";
}

const v: unknown = "hello";
if (isText(v)) console.log(v.toUpperCase());` },
          { t: 'learn', h: 'x is string',
            md: 'Write the return type as `x is string`, and the function becomes a type guard. When it returns `true`, TypeScript narrows the value it was given.',
            code: `function isText(x: unknown): x is string {
  return typeof x === "string";
}

const v: unknown = "hello";
if (isText(v)) console.log(v.toUpperCase());` },
          { t: 'learn', h: 'Guarding a shape',
            md: 'A guard can check a whole object. With `filter`, a guard also narrows a list: only the books are kept, and the result is a `Book[]`.',
            code: `type Book = { title: string; pages: number };

function isBook(x: unknown): x is Book {
  return typeof x === "object" && x !== null &&
    "title" in x && typeof x.title === "string" &&
    "pages" in x && typeof x.pages === "number";
}

const items: unknown[] = [
  { title: "Emma", pages: 474 },
  "a note",
  { title: "Kim", pages: 368 },
];
const books = items.filter(isBook);
console.log(books.length, books[1].title);` },
          { t: 'choice', q: 'What does the return type `x is Book` promise?',
            opts: ['That when the function returns `true`, `x` is a `Book`', 'That `x` is always a `Book`', 'That the function returns a `Book`', 'That `x` will be turned into a `Book`'], a: 0,
            why: 'The function still returns `true` or `false`. The return type tells TypeScript what a `true` means.' },
          { t: 'spot', q: 'TypeScript trusts a type guard completely. Which line lets through a value that isn’t really a `User`?',
            code: `type User = { name: string };\nfunction isUser(x: unknown): x is User {\n  return typeof x === "object" && x !== null;\n}\nconst u: unknown = { age: 4 };\nif (isUser(u)) console.log(u.name.length);`, a: 3,
            why: 'It checks for an object, but never for a `name`. TypeScript believes the guard, so `u.name.length` is allowed, and it crashes when it runs. A guard is only as good as its checks.' },
          { t: 'code', q: 'Write the type guard `isPoint`, which checks that a value is an object with a number `x` and a number `y`.',
            starter: `type Point = { x: number; y: number };

function isPoint() {
}

const items: unknown[] = [
  { x: 1, y: 2 }, "hello", { x: 5, y: 0 }, { x: 3 }, null,
];
const points = items.filter(isPoint);
console.log(points.length, points[0].x + points[1].x);`,
            expect: '2 6',
            must: [[/isPoint\s*\(\s*(\w+)\s*:\s*unknown\s*\)\s*:\s*\1\s+is\s+Point/, 'Type it as a guard: `function isPoint(v: unknown): v is Point`.']],
            nudge: 'An object, not `null`, with an `x` that’s a number and a `y` that’s a number.',
            hint: '`return typeof v === "object" && v !== null && "x" in v && typeof v.x === "number" && "y" in v && typeof v.y === "number";`',
            sol: `type Point = { x: number; y: number };

function isPoint(v: unknown): v is Point {
  return typeof v === "object" && v !== null &&
    "x" in v && typeof v.x === "number" &&
    "y" in v && typeof v.y === "number";
}

const items: unknown[] = [
  { x: 1, y: 2 }, "hello", { x: 5, y: 0 }, { x: 3 }, null,
];
const points = items.filter(isPoint);
console.log(points.length, points[0].x + points[1].x);` }
        ]
      },
      {
        id: 'ts11l3', title: 'Build: reading saved data', blurb: 'Three stages: parse safely, check the shape, and read a whole file', build: true,
        steps: [
          { t: 'learn', h: 'Trust nothing from outside',
            md: 'Saved data can be broken, or the wrong shape. This build reads saved players without ever crashing: each read gives back a `Result`, which either worked, with a value, or didn’t, with a reason.\n\n`Result` is generic, so the same type works for any value. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Make the generic type `Result<T>`: either `ok` is `true` with a `value`, or `ok` is `false` with an `error`. Write `parse`, which returns a `Result<unknown>`, with the error `not JSON` when `JSON.parse` throws.',
            starter: '',
            expect: 'true not JSON',
            must: [[/type\s+Result\s*<\s*T\s*>\s*=/, 'Start with `type Result<T> =`.'], [/ok\s*:\s*true\s*;\s*value\s*:\s*T/, 'One side is `{ ok: true; value: T }`.'], [/parse\s*\(\s*\w+\s*:\s*string\s*\)\s*:\s*Result\s*<\s*unknown\s*>/, 'Type it: `function parse(text: string): Result<unknown>`.'], [/try\s*\{/, 'Use `try` and `catch` around `JSON.parse`.']],
            nudge: 'Return the success from inside the `try`, and the failure from the `catch`.',
            hint: '`try { return { ok: true, value: JSON.parse(text) }; } catch { return { ok: false, error: "not JSON" }; }`. Then `const a = parse(\'{"name": "Ann"}\');`, `const b = parse("{oops");` and `console.log(a.ok, b.ok ? "fine" : b.error);`.',
            sol: TS_SAVE1 },
          { t: 'code', carry: true, q: 'Stage 2. Make a `Player` type with a `name` and a `score`, and a type guard `isPlayer`. Write `readPlayer`, which parses some text, then checks it’s a player, returning a `Result<Player>` with the error `not a player` if it isn’t.',
            starter: TS_SAVE1 + `\n`,
            expect: 'true not JSON\n12',
            must: [[/isPlayer\s*\(\s*(\w+)\s*:\s*unknown\s*\)\s*:\s*\1\s+is\s+Player/, 'Type the guard: `function isPlayer(x: unknown): x is Player`.'], [/readPlayer\s*\(\s*\w+\s*:\s*string\s*\)\s*:\s*Result\s*<\s*Player\s*>/, 'Type it: `function readPlayer(text: string): Result<Player>`.'], [/parse\s*\(\s*\w+\s*\)/, 'Use `parse` first.'], [/isPlayer\s*\(\s*[\w.]+\s*\)/, 'Check the value with `isPlayer` inside `readPlayer`.']],
            nudge: 'If the parse failed, return its result as it is. It’s already a failure.',
            hint: '`const r = parse(text); if (!r.ok) return r; if (!isPlayer(r.value)) return { ok: false, error: "not a player" }; return { ok: true, value: r.value };`. Then read `\'{"name": "Bo", "score": 12}\'`, and print its score.',
            sol: TS_SAVE2 },
          { t: 'code', carry: true, q: 'Stage 3. Read each of the three saved texts in the hint. Print `Ann: 31` for a player that reads, and `skipped, ` with the reason for one that doesn’t.',
            starter: TS_SAVE2 + `\n`,
            expect: 'true not JSON\n12\nAnn: 31\nskipped, not a player\nskipped, not JSON',
            must: [[/for\s*\(|\.forEach\s*\(/, 'Go through the texts in a loop.'], [/readPlayer\s*\(\s*\w+\s*\)/, 'Use `readPlayer` on each one.']],
            nudge: 'Check `ok` before you use `value` or `error`.',
            hint: '`const saved = [\'{"name": "Ann", "score": 31}\', \'{"name": "Cy"}\', "{oops"];`, then for each, `const r = readPlayer(text);`, and print one line or the other.',
            sol: TS_SAVE3,
            why: 'Broken text and the wrong shape both come back as a reason, never as a crash, and a `Player` only exists once it has really been checked.' }
        ]
      }
    ]
  },
  {
    id: 'ts12', title: 'Waiting, and exact values',
    lessons: [
      {
        id: 'ts12l1', title: 'Promises with types', blurb: 'Waiting for values, with their types kept',
        steps: [
          { t: 'learn', h: 'Promise<T>',
            md: 'An `async` function hands back a promise of its result. Its type says what’s coming: `Promise<number>` will be a number. Inside another `async` function, `await` waits for it, and the result has the right type.',
            code: TS_WAIT + `
async function slowDouble(n: number): Promise<number> {
  await wait(500);
  return n * 2;
}

async function main(): Promise<void> {
  console.log("working");
  const x = await slowDouble(21);
  console.log(x + 1);
}

main();` },
          { t: 'learn', h: 'Forgetting await', oops: true,
            md: 'Without `await`, you have the promise, not the number. In plain JavaScript, this quietly gives nonsense. TypeScript refuses it.',
            code: TS_WAIT + `
async function slowDouble(n: number): Promise<number> {
  await wait(500);
  return n * 2;
}

async function main(): Promise<void> {
  const x = slowDouble(21);
  console.log(x + 1);
}

main();` },
          { t: 'choice', q: 'With `async function getName(): Promise<string>`, what type is `await getName()`?',
            opts: ['`string`', '`Promise<string>`', '`void`', '`any`'], a: 0,
            why: '`await` waits for the promise, and gives you what was inside it.' },
          { t: 'learn', h: 'Waiting for several',
            md: '`Promise.all` waits for several promises at once. The types come through as a tuple, each in its place.',
            code: TS_WAIT + `
async function slowDouble(n: number): Promise<number> {
  await wait(500);
  return n * 2;
}

async function slowName(): Promise<string> {
  await wait(300);
  return "Ann";
}

async function main(): Promise<void> {
  const [n, name] = await Promise.all([
    slowDouble(4), slowName(),
  ]);
  console.log(name.toUpperCase(), n + 1);
}

main();` },
          { t: 'code', q: 'Write `delayed`, an `async` function that waits for `ms` milliseconds, then returns the text it was given, in capitals. Give it a return type.',
            starter: TS_WAIT + `
async function delayed() {
}

async function main(): Promise<void> {
  console.log(await delayed("ready", 200));
}

main();`,
            expect: 'READY',
            must: [[/async\s+function\s+delayed\s*\(\s*\w+\s*:\s*string\s*,\s*\w+\s*:\s*number\s*\)\s*:\s*Promise\s*<\s*string\s*>/, 'Type it: `async function delayed(text: string, ms: number): Promise<string>`.'], [/await\s+wait\s*\(|wait\s*\(\s*\w+\s*\)\s*\.then/, 'Wait with `await wait(ms);`.']],
            nudge: 'First `await wait(ms)`, then return the capitals.',
            hint: '`await wait(ms); return text.toUpperCase();`',
            sol: TS_WAIT + `
async function delayed(text: string,
    ms: number): Promise<string> {
  await wait(ms);
  return text.toUpperCase();
}

async function main(): Promise<void> {
  console.log(await delayed("ready", 200));
}

main();` },
          { t: 'fix', q: 'TypeScript has caught a missing `await`. Fix it, so that it prints 42.',
            starter: TS_WAIT + `
async function total(): Promise<number> {
  await wait(100);
  return 40;
}

async function main(): Promise<void> {
  const t = total();
  console.log(t + 2);
}

main();`,
            expect: '42',
            must: [[/await\s+total\s*\(|total\s*\(\s*\)\s*\.then/, 'Put `await` in front of `total()`.']],
            nudge: 'Only one word is missing.',
            hint: '`const t = await total();`',
            sol: TS_WAIT + `
async function total(): Promise<number> {
  await wait(100);
  return 40;
}

async function main(): Promise<void> {
  const t = await total();
  console.log(t + 2);
}

main();` }
        ]
      },
      {
        id: 'ts12l2', title: 'satisfies', blurb: 'Checking a value against a type, without losing what it really is',
        steps: [
          { t: 'learn', h: 'A type can forget',
            md: 'A type annotation replaces what TypeScript knew about the value. With `Record<string, string>`, any key at all is allowed, so a typing mistake isn’t caught, and you get `undefined` when it runs.',
            code: `const routes: Record<string, string> = {
  home: "/",
  about: "/about",
};
console.log(routes.abuot);` },
          { t: 'learn', h: 'satisfies checks, and keeps',
            md: '`satisfies` checks that the value fits a type, but keeps the value’s own, more exact type. Every route must still be a string, and TypeScript also knows exactly which routes there are.',
            code: `const routes = {
  home: "/",
  about: "/about",
} satisfies Record<string, string>;
console.log(routes.about);` },
          { t: 'learn', h: 'Caught', oops: true,
            md: 'Now the same mistake is caught, and TypeScript even suggests the right name.',
            code: `const routes = {
  home: "/",
  about: "/about",
} satisfies Record<string, string>;
console.log(routes.abuot);` },
          { t: 'learn', h: 'With as const',
            md: '`as const` keeps exact values and makes them `readonly`. Together with `satisfies`, you get a checked table whose keys can become a type of their own, with `keyof typeof`.',
            code: `const SIZES = {
  S: 8, M: 10, L: 12,
} as const satisfies Record<string, number>;

type Size = keyof typeof SIZES;
const s: Size = "M";
console.log(SIZES[s]);` },
          { t: 'choice', q: 'What does `satisfies` do that a type annotation doesn’t?',
            opts: ['It checks the value, but keeps the value’s own, more exact type', 'It converts the value to the type', 'It checks the value while the program runs', 'It makes every property optional'], a: 0,
            why: 'Both check the value. An annotation then forgets everything but the type you wrote; `satisfies` remembers the details.' },
          { t: 'fix', q: 'This prints `undefined`, because of a typing mistake that TypeScript didn’t catch. Swap the annotation for `satisfies`, so that it’s caught, then fix the mistake.',
            starter: `const labels: Record<string, string> = {
  save: "Save",
  quit: "Quit",
};
console.log(labels.sav);`,
            expect: 'Save',
            must: [[/\}\s*satisfies\s+Record\s*<\s*string\s*,\s*string\s*>/, 'End the object with `} satisfies Record<string, string>;`.']],
            mustNot: [[/labels\s*:\s*Record/, 'Take the annotation off `labels`.']],
            nudge: 'Move the type from after `labels` to after the closing brace, with `satisfies`.',
            hint: '`const labels = { … } satisfies Record<string, string>;`, then `console.log(labels.save);`.',
            sol: `const labels = {
  save: "Save",
  quit: "Quit",
} satisfies Record<string, string>;
console.log(labels.save);` },
          { t: 'code', q: 'Check `prices` with `satisfies`, so every price must be a number. Make a type `Item` of its keys, and write `cost`, which adds up the prices of a list of items.',
            starter: `const prices = { tea: 2, cake: 3, soup: 5 };

console.log(cost(["tea", "cake", "tea"]));`,
            expect: '7',
            must: [[/\}\s*satisfies\s+Record\s*<\s*string\s*,\s*number\s*>/, 'Check it: `const prices = { … } satisfies Record<string, number>;`.'], [/type\s+Item\s*=\s*keyof\s+typeof\s+prices/, 'Make the type from its keys: `type Item = keyof typeof prices;`.'], [/cost\s*\(\s*\w+\s*:\s*(Item\[\]|Array\s*<\s*Item\s*>)\s*\)\s*:\s*number/, 'Type it: `function cost(items: Item[]): number`.']],
            nudge: 'Then `cost(["tea", "jam"])` would be refused: there’s no jam on the list.',
            hint: '`type Item = keyof typeof prices;`, then `function cost(items: Item[]): number { let total = 0; for (const i of items) total += prices[i]; return total; }`.',
            sol: `const prices = {
  tea: 2, cake: 3, soup: 5,
} satisfies Record<string, number>;
type Item = keyof typeof prices;

function cost(items: Item[]): number {
  let total = 0;
  for (const i of items) total += prices[i];
  return total;
}

console.log(cost(["tea", "cake", "tea"]));` }
        ]
      },
      {
        id: 'ts12l3', title: 'Build: a to-do list', blurb: 'Three stages: add tasks, move them along, and print the list', build: true,
        steps: [
          { t: 'learn', h: 'Everything together',
            md: 'The last build of the level is a to-do list. A union says what a task’s status can be, a class keeps the tasks private, and a `Record` gives every status its mark.\n\nThe types are given. It’s built in three stages, and your code carries over from each stage to the next.' },
          { t: 'code', q: 'Stage 1. Write the class `TodoList`, with a private list of tasks and a private `nextId` that starts at 1. `add` takes a title, makes a task with the next id and the status `todo`, keeps it, and returns it. `count` returns how many tasks there are.',
            starter: TS_TODO_TYPES,
            expect: '2 2 todo',
            must: [[/class\s+TodoList\b/, 'Start with `class TodoList {`.'], [/private\s+tasks\s*:\s*(Task\[\]|Array\s*<\s*Task\s*>)/, 'Keep the tasks private: `private tasks: Task[] = [];`.'], [/private\s+nextId\b/, 'Keep the next id private too: `private nextId = 1;`.'], [/add\s*\(\s*\w+\s*:\s*string\s*\)\s*:\s*Task/, 'Type it: `add(title: string): Task`.'], [/count\s*\(\s*\)\s*:\s*number/, 'Type it: `count(): number`.']],
            nudge: '`this.nextId++` gives the current id, then moves it on.',
            hint: 'In `add`: `const t: Task = { id: this.nextId++, title, status: "todo" }; this.tasks.push(t); return t;`. Then `const list = new TodoList();`, add `"Buy milk"`, `const t = list.add("Write tests");` and `console.log(list.count(), t.id, t.status);`.',
            sol: TS_TODO1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `move`, which gives the task with an id a new status, returning `false` if there’s no such task. Add `byStatus`, which returns the tasks with a status. Move task 2 to `doing`, try task 9, and print the titles still to do.',
            starter: TS_TODO1 + `\n`,
            expect: "2 2 todo\ntrue false\n['Buy milk']",
            must: [[/move\s*\(\s*\w+\s*:\s*number\s*,\s*\w+\s*:\s*Status\s*\)\s*:\s*boolean/, 'Type it: `move(id: number, status: Status): boolean`.'], [/byStatus\s*\(\s*\w+\s*:\s*Status\s*\)\s*:\s*(Task\[\]|Array\s*<\s*Task\s*>)/, 'Type it: `byStatus(status: Status): Task[]`.'], [/\.find(Index)?\s*\(|for\s*\(\s*const\s+\w+\s+of\s+this\.tasks/, 'Use `find` to look the task up.']],
            nudge: '`find` might find nothing, and TypeScript won’t let you forget it.',
            hint: '`const t = this.tasks.find(x => x.id === id); if (t === undefined) return false; t.status = status; return true;`. Then `console.log(list.move(2, "doing"), list.move(9, "done"));` and `console.log(list.byStatus("todo").map(x => x.title));`.',
            sol: TS_TODO2 },
          { t: 'code', carry: true, q: 'Stage 3. Make `MARK`, a `Record` that gives every status a mark: `[ ]` for todo, `[~]` for doing and `[x]` for done. Add `print`, which prints each task’s mark and title. Mark task 1 as done, and print the list.',
            starter: TS_TODO2 + `\n`,
            expect: "2 2 todo\ntrue false\n['Buy milk']\n[x] Buy milk\n[~] Write tests",
            must: [[/MARK\s*:\s*Record\s*<\s*Status\s*,\s*string\s*>/, 'Type it: `const MARK: Record<Status, string> = { … };`.'], [/print\s*\(\s*\)\s*:\s*void/, 'Type it: `print(): void`.'], [/MARK\s*\[/, 'Look each mark up in `MARK`.']],
            nudge: 'Put `MARK` near the top, after the types. Because it’s a `Record<Status, string>`, leaving a status out is refused.',
            hint: '`const MARK: Record<Status, string> = { todo: "[ ]", doing: "[~]", done: "[x]" };`. In `print`: `for (const t of this.tasks) console.log(MARK[t.status] + " " + t.title);`. Then `list.move(1, "done");` and `list.print();`.',
            sol: TS_TODO3,
            why: 'That completes Level 3. Classes that guard their own data, types made from other types, data from outside checked before it’s trusted, and promises with their types kept. It’s the TypeScript that real projects are written in.' }
        ]
      }
    ]
  }
);
